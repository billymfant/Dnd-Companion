# Local model runtime

The preview uses the existing ComfyUI Python and Qwen3-VL-2B-Instruct weights.
It never downloads model weights. Local Qwen is experimental; it runs offline and
has lower narration and reasoning quality than a stronger OpenAI API model.
An end-to-end browser playtest completed and persisted a constrained turn in about
55 seconds on this machine. This verifies the connection and save path, not reliable
game-master quality across campaigns. Expect slow turns; OpenAI remains available
in AI settings when a private API key is provided.

Structured generations use lm-format-enforcer to restrict tokens to JSON matching
a bounded copy of the shared response schema. The backend still validates every
complete result before changing the campaign. A token-limit cutoff is incomplete,
never a saved turn. No partial JSON, invented defaults or scripted fallback is used.

The optional decoder dependency is installed only into `artifacts/python_site`:

```powershell
& 'F:\ComfyUI\ComfyUI-Easy-Install\python_embeded\python.exe' -B -m pip install --target 'artifacts/python_site' -r scripts/local-model-requirements.txt
```

`npm run preview:test` starts the loopback model process and the preview backend.
Use the authenticated AI settings to connect Local Qwen or provide an OpenAI key.
The loopback model token is generated per launcher session; it is not persisted.
All model/runtime caches are under workspace artifacts. Stop the launcher normally
to stop its owned Python child.
