import { loadEnv } from 'vite'
const env = loadEnv('development', process.cwd(), 'VITE_')
const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/realms?select=id&limit=1`, { headers: { apikey: env.VITE_SUPABASE_ANON_KEY } })
console.log(JSON.stringify({ status: response.status, result: await response.json() }))
