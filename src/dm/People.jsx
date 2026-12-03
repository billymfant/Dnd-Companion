import { findPortrait } from './campaign-art.js'

// The people of the adventure, for the DM: who is in this scene, who the party has already met,
// how to play each of them, and a notes box per person that is saved with the session.
// "Show to players" puts only the name, role and portrait on the players' screen, never secrets.
function Person({ npc, portrait, run, onChange, here }) {
  const showing = run.shown?.npcId === npc.id
  return <li className="grid gap-2 rounded border border-panel-2 p-3">
    <div className="flex items-start gap-3">
      {portrait && <img className="dm-npc-portrait" src={portrait} alt={`Portrait of ${npc.name}`} loading="lazy" />}
      <div className="grid gap-1">
        <strong className="text-lg">{npc.name}</strong>
        <span className="text-sm text-muted">{[npc.role, here && 'in this scene'].filter(Boolean).join(' · ')}</span>
      </div>
    </div>
    {npc.wants && <p><em>Wants:</em> {npc.wants}</p>}
    {npc.personality && <p><em>Manner:</em> {npc.personality}</p>}
    {npc.voice_tip && <p><em>Playing them:</em> {npc.voice_tip}</p>}
    {npc.reward && <p><em>Loot or reward:</em> {npc.reward}</p>}
    {npc.secret && <details><summary className="cursor-pointer text-gold">Secret (DM only)</summary><p className="pt-1">{npc.secret}</p></details>}
    {npc.interactions?.length > 0 && <details><summary className="cursor-pointer text-gold">What the players might do ({npc.interactions.length})</summary>
      <ul className="grid list-disc gap-1 pl-5 pt-1">{npc.interactions.map((choice, i) => <li key={i}><strong>{choice.label}:</strong> {choice.result}</li>)}</ul></details>}
    <label className="grid gap-1 text-sm">Your notes on {npc.name}
      <textarea className="sr-input w-full" rows={2} maxLength={2000} placeholder="Promises made, what the party told them, how they feel about the party…"
        value={run.npcNotes?.[npc.id] ?? ''} onChange={(event) => onChange({ npcNotes: { ...run.npcNotes, [npc.id]: event.target.value } })} />
    </label>
    <div><button type="button" className="dm-control" aria-pressed={showing}
      onClick={() => onChange({ shown: showing ? { sceneId: run.shown.sceneId, board: false } : { sceneId: run.sceneId, board: false, npcId: npc.id } })}>
      {showing ? 'Showing to players · stop' : 'Show to players'}</button></div>
  </li>
}

export default function People({ pkg, scene, run, art, onChange }) {
  const here = pkg.npcs.filter((npc) => scene.npcIds.includes(npc.id))
  const seen = new Set(pkg.scenes.filter((entry) => run.visited.includes(entry.id)).flatMap((entry) => entry.npcIds))
  const met = pkg.npcs.filter((npc) => seen.has(npc.id) && !scene.npcIds.includes(npc.id))
  const later = pkg.npcs.filter((npc) => !seen.has(npc.id) && !scene.npcIds.includes(npc.id))
  const list = (npcs, isHere) => <ul className="grid gap-2">{npcs.map((npc) =>
    <Person key={npc.id} npc={npc} here={isHere} portrait={findPortrait(art, pkg.id, npc.id)} run={run} onChange={onChange} />)}</ul>
  return <section className="grid gap-3 rounded-lg border border-panel-2 bg-panel p-4" aria-labelledby="dm-people">
    <h3 id="dm-people" className="text-lg text-gold">People</h3>
    {pkg.npcs.length === 0 && <p>This adventure lists no named characters.</p>}
    {here.length > 0 ? <><h4 className="text-gold">In this scene</h4>{list(here, true)}</> : pkg.npcs.length > 0 && <p className="text-muted">Nobody named is in this scene.</p>}
    {met.length > 0 && <><h4 className="text-gold">Already met</h4>{list(met, false)}</>}
    {later.length > 0 && <details><summary className="cursor-pointer text-gold">Not met yet ({later.length})</summary><div className="pt-2">{list(later, false)}</div></details>}
  </section>
}
