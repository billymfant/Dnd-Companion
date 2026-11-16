import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
export function startLocalModel({token=randomBytes(32).toString('hex'),onOutput=chunk=>process.stdout.write(chunk)}={}) {
 const child=spawn('F:\\ComfyUI\\ComfyUI-Easy-Install\\python_embeded\\python.exe',['-B',resolve('scripts/local-model-server.py')],{cwd:resolve('.'),windowsHide:true,env:{...process.env,SPIRIT_LOCAL_MODEL_TOKEN:token,PYTHONDONTWRITEBYTECODE:'1',HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1'},stdio:['ignore','pipe','pipe']})
 child.stdout.on('data',onOutput);child.stderr.on('data',onOutput)
 return {child,token,stop:()=>child.kill()}
}
if(process.argv[1]&&resolve(process.argv[1])===resolve('scripts/start-local-model.mjs')){
 const {child}=startLocalModel({token:process.env.SPIRIT_LOCAL_MODEL_TOKEN})
 process.on('SIGINT',()=>child.kill());process.on('SIGTERM',()=>child.kill());child.on('exit',code=>process.exit(code||0))
}
