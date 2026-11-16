import { useEffect, useRef, useState } from 'react'
import { Field, Notice } from './components.jsx'

export function CharacterPortrait({identity={},className=''}){
  if(identity.avatarUrl)return <img className={`sr-character-portrait ${className}`} src={identity.avatarUrl} alt={`${identity.name||'Your character'} portrait`}/>
  const initials=(identity.name||'?').trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('')
  return <div className={`sr-character-portrait sr-empty-portrait ${className}`} role="img" aria-label="Character portrait not uploaded"><span>{initials}</span></div>
}

export function CharacterBanner({identity={},subtitle,compact=false}){
  return <section className={`sr-character-banner sr-image-banner ${identity.bannerUrl?'has-upload':''} ${compact?'is-compact':''}`}>
    {identity.bannerUrl&&<><img className="sr-banner-upload" src={identity.bannerUrl} alt={`${identity.name||'Your character'} banner`}/><div className="sr-banner-shade" aria-hidden="true"/></>}
    <CharacterPortrait identity={identity}/>
    <div className="sr-banner-identity"><p className="sr-eyebrow">{identity.title||'YOUR ADVENTURER'}</p><h2>{identity.name||'Your character'}</h2><p>{subtitle||[identity.race,identity.class,identity.background].filter(Boolean).join(' · ')||'Your portrait and banner will appear here.'}</p></div>
  </section>
}

async function prepareImage(file,kind){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw new Error('Choose a PNG, JPEG or WebP image under 5 MB.')
  const bitmap=await createImageBitmap(file)
  try{
    const width=kind==='bannerUrl'?1280:400,height=kind==='bannerUrl'?400:500,limit=kind==='bannerUrl'?180000:90000
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
    const scale=Math.max(width/bitmap.width,height/bitmap.height)
    canvas.getContext('2d').drawImage(bitmap,(width-bitmap.width*scale)/2,(height-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale)
    for(const quality of [.85,.7,.55,.4]){const image=canvas.toDataURL('image/webp',quality);if(image.length<=limit)return image}
    throw new Error('That image is too detailed to save. Try a smaller image.')
  }finally{bitmap.close()}
}

export default function CharacterAppearance({value={},name,onChange,hideBanner=false,onBusyChange}){
  const [error,setError]=useState(''),[uploading,setUploading]=useState('')
  const latest=useRef(value);latest.current=value
  useEffect(()=>{onBusyChange?.(Boolean(uploading))},[uploading,onBusyChange])
  async function upload(event,kind){
    const file=event.target.files?.[0];if(!file)return
    setError('');setUploading(kind);onBusyChange?.(true)
    try{const image=await prepareImage(file,kind);onChange({...latest.current,[kind]:image})}catch(e){setError(e.message)}finally{setUploading('');onBusyChange?.(false);event.target.value=''}
  }
  return <div className="sr-appearance-editor sr-character-images">
    {!hideBanner&&<CharacterBanner identity={{...value,name}}/>}
    <p className="sr-build-explanation">Upload your own character art and a wide banner. Images are cropped to fit and resized on this device before saving.</p>
    <div className="sr-image-upload-grid">
      <section className="sr-image-upload-field"><Field label="Character portrait" hint="PNG, JPEG or WebP, up to 5 MB. A vertical image works best."><input type="file" accept="image/png,image/jpeg,image/webp" disabled={Boolean(uploading)} onChange={e=>upload(e,'avatarUrl')}/></Field>{value.avatarUrl&&<button type="button" className="sr-text-button" disabled={Boolean(uploading)} onClick={()=>onChange({...value,avatarUrl:''})}>Remove portrait</button>}</section>
      <section className="sr-image-upload-field"><Field label="Character banner" hint="PNG, JPEG or WebP, up to 5 MB. A wide image around 3:1 works best."><input type="file" accept="image/png,image/jpeg,image/webp" disabled={Boolean(uploading)} onChange={e=>upload(e,'bannerUrl')}/></Field>{value.bannerUrl&&<button type="button" className="sr-text-button" disabled={Boolean(uploading)} onClick={()=>onChange({...value,bannerUrl:''})}>Remove banner</button>}</section>
    </div>
    <Field label="Character title" hint="Optional: a nickname, calling or earned title."><input maxLength={80} value={value.title||''} onChange={e=>onChange({...value,title:e.target.value})} placeholder="Keeper of the last lantern"/></Field>
    {uploading&&<p className="sr-small" role="status">Preparing your {uploading==='bannerUrl'?'banner':'portrait'}…</p>}{error&&<Notice error>{error}</Notice>}
  </div>
}
