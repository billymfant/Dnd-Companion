import { chromium } from 'playwright'
const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
try{
  const page=await browser.newPage();page.setDefaultTimeout(12000)
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort())
  await page.goto('http://localhost:5174/account')
  await page.getByLabel('Email address').fill('admin@spirit.local');await page.getByLabel('Password',{exact:true}).fill('RealmPreview!2026')
  await page.getByRole('button',{name:/Sign in/}).last().click();await page.getByRole('heading',{name:'Where to, Preview Admin?'}).waitFor()
  await page.evaluate(()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('sb-')&&k.endsWith('-auth-token'));const session=JSON.parse(localStorage.getItem(key));const parts=session.access_token.split('.');parts[2]='old-server-signature';session.access_token=parts.join('.');localStorage.setItem(key,JSON.stringify(session))})
  await page.reload();await page.getByRole('heading',{name:'Welcome back.'}).waitFor()
  await page.getByLabel('Email address').fill('admin@spirit.local');await page.getByLabel('Password',{exact:true}).fill('RealmPreview!2026')
  await page.getByRole('button',{name:/Sign in/}).last().click();await page.getByRole('heading',{name:'Where to, Preview Admin?'}).waitFor()
  console.log('PASS: stale local session returns to sign-in and the same preview credentials work again. Actual API, no mocks.')
}finally{await browser.close()}
