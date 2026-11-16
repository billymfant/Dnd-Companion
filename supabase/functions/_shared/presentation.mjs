// Uploaded art belongs in storage and character UI, never in text-model prompts.
const artKeys=new Set(['avatarUrl','avatar_url','bannerUrl','banner_url'])
export function modelData(value){
  if(typeof value==='string')return value.startsWith('data:image/')?'[uploaded image]':value
  if(Array.isArray(value))return value.map(modelData)
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([key])=>!artKeys.has(key)&&key!=='build'&&key!=='customization').map(([key,item])=>[key,modelData(item)]))
  return value
}
export function singleCopyArtwork(sheet){
  if(!sheet?.build)return sheet
  const build={...sheet.build},identity=build.identity?{...build.identity}:undefined,customization=build.customization?{...build.customization}:undefined
  for(const key of artKeys){delete build[key];if(identity)delete identity[key];if(customization)delete customization[key]}
  if(identity)build.identity=identity
  if(customization)build.customization=customization
  return {...sheet,build}
}
