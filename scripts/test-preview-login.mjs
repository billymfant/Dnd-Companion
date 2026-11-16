import test from 'node:test'
import assert from 'node:assert/strict'
import { createPreviewBackend } from './lib/spirit-preview.mjs'

test('local preview requires its test login and persists the realm flow', async () => {
  const backend = createPreviewBackend({ password: 'TestPreview!123' })
  await new Promise(resolve => backend.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${backend.address().port}`
  let token
  const request = async (path, body, auth = true) => {
    const response = await fetch(base+path, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type':'application/json', ...(auth && token ? {Authorization:`Bearer ${token}`} : {}) }, ...(body === undefined ? {} : {body:JSON.stringify(body)}) })
    return {status:response.status, data:await response.json()}
  }
  try {
    assert.equal((await request('/rest/v1/realms')).status,401)
    assert.equal((await request('/auth/v1/token?grant_type=password',{email:'admin@spirit.local',password:'wrong'})).status,400)
    const login = await request('/auth/v1/token?grant_type=password',{email:'admin@spirit.local',password:'TestPreview!123'})
    assert.equal(login.status,200)
    token=login.data.access_token
    assert.ok(token)
    assert.equal((await request('/rest/v1/realms')).data.length,2)
    const created=await request('/rest/v1/rpc/create_realm',{p_name:'My Test Realm',p_ruleset:'story',p_capacity:8,p_display_name:'Admin'})
    assert.equal(created.status,200)
    const rid=created.data
    const answers=Object.fromEntries(Array.from({length:10},(_,i)=>[`q${i+1}`,'A shared answer']))
    await request('/rest/v1/rpc/save_realm_answers',{p_realm:rid,p_answers:answers})
    const generated=await request('/functions/v1/spirit',{realm_id:rid,mode:'generate',request_id:crypto.randomUUID()})
    assert.equal(generated.status,200)
    await request('/rest/v1/rpc/save_realm_hero',{p_realm:rid,p_name:'Mira',p_sheet:{identity:{name:'Mira'},inventory:[]}})
    const turnId=crypto.randomUUID()
    const action={realm_id:rid,mode:'turn',action:'I investigate the gate.',roll:true,request_id:turnId}
    assert.equal((await request('/functions/v1/spirit',action)).status,200)
    assert.equal((await request('/functions/v1/spirit',action)).data.already_saved,true)
    const events=(await request(`/rest/v1/realm_events?realm_id=eq.${rid}`)).data
    assert.equal(events.length,4)
    assert.match(events.find(e=>e.kind==='spirit').content,/preview/i)
    assert.equal((await request('/rest/v1/rpc/unknown',{})).status,404)
  } finally { await new Promise(resolve=>backend.close(resolve)) }
})
