import { createServer } from 'vite'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { startLocalModel } from './start-local-model.mjs'
import { createPreviewBackend, PREVIEW_EMAIL } from './lib/spirit-preview.mjs'

const password='RealmPreview!2026'
const localModel=existsSync('F:/ComfyUI/ComfyUI-Easy-Install/python_embeded/python.exe')?startLocalModel():null
process.on('exit',()=>localModel?.stop())
localModel?.child.on('error',()=>console.log('Local model could not start; OpenAI remains available.'))
const backend=createPreviewBackend({password,localToken:localModel?.token,filename:resolve('artifacts/spirit-preview.json')})
await new Promise((resolve,reject)=>{backend.once('error',reject);backend.listen(54329,'127.0.0.1',resolve)})
const vite=await createServer({server:{host:'127.0.0.1',port:5174,strictPort:true,fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/artifacts/spirit-preview.json','**/artifacts/spirit-preview.json.tmp']}},define:{'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('local-preview-public-key'),'import.meta.env.VITE_SPIRIT_PREVIEW':JSON.stringify('true')}})
await vite.listen()
console.log(`Local preview: http://localhost:5174/account\nTest ID: ${PREVIEW_EMAIL}\nTest password: ${password}\nScripted preview until you connect your API in the authenticated AI settings. Keys stay in server memory and clear on restart. Saves: artifacts/spirit-preview.json.`)
async function stop(){localModel?.stop();await vite.close();backend.close();process.exit(0)}
process.on('SIGINT',stop);process.on('SIGTERM',stop)
