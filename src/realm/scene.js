export function defaultChoices(location='this place') {
  return [
    {label:'Take a closer look',action:`I carefully look around ${location}, watching for clues or danger.`,explanation:'Describe what you investigate. The Spirit tells you what you notice and asks for a roll only when the outcome is uncertain.'},
    {label:'Speak to someone',action:'I approach someone nearby and ask what is happening here.',explanation:'Speak as your character or describe what you want to say. You do not need to act or use a special voice.'},
    {label:'Find a way forward',action:'I look for a safe path toward our current objective.',explanation:'You can explore, negotiate, help someone, or suggest a different plan. There is no fixed list of moves.'},
  ]
}
export function currentScene(realm,events=[]) {
  const latest=events.filter(e=>e.kind==='spirit').at(-1)
  const structured=realm.state?.scene
  return {
    title:structured?.title || realm.state?.location || 'Your adventure begins',
    mood:structured?.mood || (/tower|dark|ruin|cave/i.test(realm.state?.location || '')?'mystery':'forest'),
    prose:latest?.content || realm.world?.opening || 'The realm is waiting for your first step.',
    choices:structured?.choices?.length?structured.choices:defaultChoices(realm.state?.location),
    tip:structured?.tip || 'Choose a suggestion or describe your own idea. You are free to try something unexpected.',
    eventId:latest?.id || 0,
  }
}
export function sceneRoll(events,eventId){
  const player=events.filter(e=>e.kind==='player'&&e.id<eventId).at(-1)
  return events.filter(e=>e.kind==='dice'&&e.id>(player?.id||0)&&e.id<eventId).at(-1)||null
}
