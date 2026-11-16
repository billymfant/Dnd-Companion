"""Offline, loopback-only Qwen text inference using the existing Comfy runtime."""
import os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
for key in ['HF_HOME', 'TORCH_HOME', 'CUDA_CACHE_PATH', 'TRITON_CACHE_DIR', 'TORCHINDUCTOR_CACHE_DIR']:
    os.environ[key] = str(ROOT / 'artifacts' / 'local-model-cache')
(ROOT / 'artifacts' / 'local-model-cache').mkdir(parents=True, exist_ok=True)
os.environ['HF_HUB_OFFLINE'] = '1'
os.environ['TRANSFORMERS_OFFLINE'] = '1'
os.environ['PYTHONDONTWRITEBYTECODE'] = '1'
import json, secrets, threading, time, sys
sys.path.insert(0,str(ROOT / 'scripts' / 'lib'))
from local_model_format import bounded_schema, generation_complete
sys.path.append(str(ROOT / 'artifacts' / 'python_site'))
try:
    from lmformatenforcer import JsonSchemaParser
    from lmformatenforcer.integrations.transformers import build_token_enforcer_tokenizer_data, build_transformers_prefix_allowed_tokens_fn
    from jsonschema import validate as validate_json_schema
except ImportError:
    print('Local Qwen decoder dependency missing. Run the workspace-only install command in docs/local-model-runtime.md. OpenAI remains available.', flush=True)
    raise SystemExit(1)
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import torch
from transformers import AutoProcessor, Qwen3VLForConditionalGeneration
MODEL_PATH = r'F:\ComfyUI\ComfyUI-Easy-Install\ComfyUI\models\LLM\Qwen-VL\Qwen3-VL-2B-Instruct'
TOKEN = os.environ.get('SPIRIT_LOCAL_MODEL_TOKEN', '')
if not TOKEN:
    raise RuntimeError('SPIRIT_LOCAL_MODEL_TOKEN is required; use the Node launcher.')
print('Loading existing local Qwen model offline...', flush=True)
model = Qwen3VLForConditionalGeneration.from_pretrained(MODEL_PATH, local_files_only=True, dtype=torch.bfloat16, device_map='cuda', attn_implementation='sdpa')
processor = AutoProcessor.from_pretrained(MODEL_PATH, local_files_only=True)
print('Preparing JSON-constrained decoder...', flush=True)
tokenizer_data = build_token_enforcer_tokenizer_data(processor.tokenizer)
lock = threading.Lock()
class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_): pass
    def send_json(self, status, value):
        data = json.dumps(value).encode()
        self.send_response(status); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)
    def authorized(self):
        return secrets.compare_digest(self.headers.get('Authorization',''), 'Bearer ' + TOKEN)
    def do_GET(self):
        if not self.authorized(): return self.send_json(401, {'error':'Unauthorized'})
        self.send_json(200, {'ready':True,'model':'Qwen3-VL-2B-Instruct'})
    def do_POST(self):
        if not self.authorized(): return self.send_json(401, {'error':'Unauthorized'})
        if self.path != '/v1/responses': return self.send_json(404, {'error':'Not found'})
        if not lock.acquire(blocking=False): return self.send_json(409, {'error':'Model busy; retry shortly'})
        try:
            length = int(self.headers.get('Content-Length','0'))
            if length < 1 or length > 150000: raise ValueError('Invalid request length')
            body = json.loads(self.rfile.read(length))
            instructions = str(body.get('instructions','You are a helpful assistant.'))
            input_text = str(body.get('input',''))
            schema = body.get('text',{}).get('format',{}).get('schema')
            if schema:
                schema = bounded_schema(schema)
                instructions += '\nBe concise: narration is 2-4 short sentences (at most 90 words), summary at most 100 words, private memory at most 150 words. Choices and tips are brief. Use empty hero_updates when no resource changes. Return ONLY one valid JSON object, no markdown or extra commentary. All keys and values must match this JSON Schema: ' + json.dumps(schema, separators=(',',':'))
            if len(input_text) + len(instructions) > 30000: raise ValueError('Local context is too large; use a smaller campaign context or OpenAI.')
            messages = [{'role':'system','content':[{'type':'text','text':instructions}]},{'role':'user','content':[{'type':'text','text':input_text}]}]
            inputs = processor.apply_chat_template(messages, tokenize=True, add_generation_prompt=True, return_dict=True, return_tensors='pt').to('cuda')
            generation_started = time.monotonic()
            with torch.inference_mode():
                generation = {'prefix_allowed_tokens_fn':build_transformers_prefix_allowed_tokens_fn(tokenizer_data,JsonSchemaParser(schema))} if schema else {}
                outputs = model.generate(**inputs, max_new_tokens=min(2048,max(16,int(body.get('max_output_tokens',512)))), do_sample=False, **generation)
            new_tokens = outputs[:,inputs['input_ids'].shape[1]:]
            text = processor.batch_decode(new_tokens,skip_special_tokens=True,clean_up_tokenization_spaces=False)[0]
            eos = model.generation_config.eos_token_id
            eos_ids = set(eos if isinstance(eos,list) else [eos]) | {processor.tokenizer.eos_token_id}
            complete = generation_complete(new_tokens[0].tolist(),eos_ids)
            if complete and schema:
                validate_json_schema(json.loads(text),schema)
            print(json.dumps({'generation_seconds':round(time.monotonic()-generation_started,2),'output_tokens':int(new_tokens.shape[1]),'finish_reason':'eos' if complete else 'max_tokens','constrained':bool(schema)}),flush=True)
            self.send_json(200, {'status':'completed' if complete else 'incomplete','output':[{'content':[{'type':'output_text','text':text}]}]})
        except Exception as error:
            import traceback; traceback.print_exc()
            self.send_json(400, {'error':type(error).__name__})
        finally:
            lock.release()
server = ThreadingHTTPServer(('127.0.0.1',54330),Handler)
print('Local Qwen ready at 127.0.0.1:54330', flush=True)
server.serve_forever()
