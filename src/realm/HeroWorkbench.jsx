import { useState } from 'react'
import { customizeHero, equipHeroItem, friendlyError } from './api.js'
import { normalizeInventory, ABILITY_HELP, armorClass } from './character.js'
import CharacterAppearance, { CharacterBanner } from './CharacterAppearance.jsx'
import BuildAssistant from './BuildAssistant.jsx'
import { Notice } from './components.jsx'
import './hero.css'

const signed = n => `${n >= 0 ? '+' : ''}${n}`
const label = value => typeof value === 'string' ? value : value?.name || value?.title || 'Recorded choice'
const asList = value => Array.isArray(value) ? value : value ? [value] : []
function Records({ title, entries, empty }) {
  const values = asList(entries)
  return <section className="sr-workbench-section"><h3>{title}</h3>{values.length ? values.map((entry, i) => <details key={`${label(entry)}-${i}`}><summary>{label(entry)}</summary><p>{entry?.desc || entry?.description || 'Ask the Spirit how this applies to your character and the current scene.'}</p></details>) : <p className="sr-small">{empty || 'Nothing recorded yet.'}</p>}</section>
}

export default function HeroWorkbench({ hero, realmId, refresh, onAction }) {
  const sheet = hero.sheet || {}, identity = { ...sheet.identity, name: hero.name || sheet.identity?.name }
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({})
  const [busy, setBusy] = useState(false)
  const [uploading,setUploading] = useState(false)
  const [error, setError] = useState('')
  const inventory = normalizeInventory(sheet), scores = sheet.abilities?.scores || {}
  const dex = Math.floor((Number(scores.dexterity ?? 10) - 10) / 2)
  const magic = sheet.spellcasting
  const spells = [...new Map([...(asList(magic?.spells)), ...asList(magic?.known), ...asList(magic?.prepared), ...asList(magic?.spellbook)].map(x => [label(x).toLowerCase(), x])).values()]
  async function save(operation) {
    setBusy(true); setError('')
    try { await operation(); await refresh(); setEditing(false) }
    catch (e) { setError(friendlyError(e)) }
    finally { setBusy(false) }
  }
  function editAppearance() {
    setDraft(Object.fromEntries(['title','avatarUrl','bannerUrl'].filter(k => identity[k] !== undefined).map(k => [k, identity[k]])))
    setEditing(true)
  }
  const stats = [
    ['Hit points', sheet.hp ? `${sheet.hp.current} / ${sheet.hp.max}` : '—', 'Your staying power. Damage lowers current hit points; healing restores them, up to your maximum.'],
    ['Armor class', sheet.ruleset === 'story' ? sheet.ac ?? '—' : armorClass(sheet, inventory), 'AC is the number an attack must meet to hit you. Equipped armor, a shield and your abilities can affect it.'],
    ['Speed', sheet.speed != null ? `${sheet.speed} ft.` : '—', 'The distance you can usually move on your turn. Terrain and conditions can change this.'],
    ['Initiative', Object.keys(scores).length ? signed(sheet.initiative ?? dex) : '—', 'Add this bonus to a d20 roll to help determine who acts first in combat.'],
    ['Proficiency', Object.keys(scores).length ? signed(sheet.proficiencyBonus ?? (2 + Math.floor(((sheet.level || 1) - 1) / 4))) : '—', 'Add this bonus when a rule says you are trained in the skill, weapon, tool or saving throw.'],
  ]
  return <div className="sr-workbench">
    <CharacterBanner identity={identity} subtitle={[identity.race, identity.class || sheet.class, identity.background, `Level ${sheet.level || 1}`].filter(Boolean).join(' · ')}/>
    <div className="sr-workbench-toolbar"><p className="sr-small">YOUR CHARACTER · EQUIPMENT & ABILITIES</p><button className="sr-secondary" onClick={editAppearance} disabled={busy} aria-expanded={editing}>Edit character images</button></div>
    {error && <Notice error>{error}</Notice>}
    {editing && <form className="sr-workbench-editor" onSubmit={e => { e.preventDefault(); if(!uploading)save(() => customizeHero(realmId, draft)) }}><CharacterAppearance value={draft} name={identity.name} onChange={setDraft} onBusyChange={setUploading}/><div className="sr-workbench-actions"><button className="sr-button" disabled={busy||uploading}>{busy ? 'Saving…' : 'Save images'}</button><button type="button" className="sr-secondary" disabled={busy||uploading} onClick={() => setEditing(false)}>Cancel</button></div></form>}
    <dl className="sr-workbench-stats">{stats.map(([name,value,help]) => <div key={name}><dt>{name}</dt><dd>{value}</dd><details><summary>What is {name.toLowerCase()}?</summary><p>{help}</p></details></div>)}</dl>
    {sheet.hp?.temp > 0 && <p className="sr-small">Temporary hit points: {sheet.hp.temp}. These absorb damage before your current hit points.</p>}
    {!!Object.keys(scores).length && <section className="sr-workbench-section"><h3>Ability scores</h3><p className="sr-small">Your score describes the ability. The modifier is the number you usually add to a d20 roll.</p><dl className="sr-workbench-abilities">{Object.entries(ABILITY_HELP).map(([key,help]) => <div key={key}><dt>{help.name}</dt><dd>{scores[key] ?? '—'} <strong>{scores[key] != null ? signed(Math.floor((scores[key]-10)/2)) : '—'}</strong></dd><details><summary>{help.short}</summary><p>{help.example}</p></details></div>)}</dl></section>}
    <div className="sr-workbench-columns"><div>
      <section className="sr-workbench-section"><h3>Equipment</h3><p className="sr-small">Equip items you carry to update your loadout. The Spirit checks hand limits, training and special rules during play.</p><dl className="sr-workbench-slots">{[['body','Body'],['hands','Hands'],['shield','Shield']].map(([slot,name]) => <div key={slot}><dt>{name}</dt><dd>{inventory.filter(x => x.equipped && (slot === 'hands' ? ['hand','hands'].includes(x.slot) : x.slot === slot)).map(x => x.name).join(', ') || 'Nothing equipped'}</dd></div>)}</dl></section>
      <section className="sr-workbench-section"><div className="sr-workbench-section-heading"><h3>Backpack</h3><span className="sr-small">{inventory.reduce((n,x) => n + x.weight*x.qty,0)} lb. recorded</span></div>{inventory.length ? <div className="sr-workbench-table-wrap"><table className="sr-workbench-inventory"><caption className="sr-workbench-caption">Your recorded items and equipment</caption><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Weight</th><th scope="col">Equipped</th><th scope="col">Description & actions</th></tr></thead><tbody>{inventory.map(item => <tr key={item.id}><th scope="row">{item.name}</th><td>{item.qty}</td><td>{item.weight} lb.</td><td>{['body','hand','hands','shield'].includes(item.slot) ? <button className="sr-secondary" disabled={busy || item.qty < 1} aria-pressed={item.equipped} aria-label={`${item.equipped ? 'Unequip' : 'Equip'} ${item.name}`} onClick={() => save(() => equipHeroItem(realmId,item.id,!item.equipped))}>{item.equipped ? 'Unequip' : 'Equip'}</button> : '—'}</td><td><p>{item.desc}</p><button className="sr-text-button" disabled={busy || item.qty < 1} onClick={() => onAction?.(`I use my ${item.name}. Help me resolve what happens.`)}>Use {item.name}</button></td></tr>)}</tbody></table></div> : <p className="sr-small">No items recorded yet. Tell the Spirit when you pick something up.</p>}<p className="sr-footnote">Using an item opens an adventure action. The Spirit resolves its effect and any resource changes.</p></section>
      <section className="sr-workbench-section"><h3>Currency</h3><dl className="sr-workbench-coins">{[['cp','Copper'],['sp','Silver'],['ep','Electrum'],['gp','Gold'],['pp','Platinum']].map(([key,name]) => <div key={key}><dt>{name}</dt><dd>{sheet.currency?.[key] ?? 0} <small>{key}</small></dd></div>)}</dl></section>
      <Records title="Current conditions" entries={sheet.conditions || sheet.combatState?.conditions} empty="No active conditions."/>
      <Records title="Skills & training" entries={sheet.skills || Object.keys(sheet.proficiencies?.skills || {}).map(x => x.replaceAll('_',' '))}/>
      <Records title="Feats & features" entries={[...asList(sheet.originFeat),...asList(sheet.features)].filter((x,i,all) => all.findIndex(y => label(y) === label(x)) === i)}/>
      {magic && <section className="sr-workbench-section"><h3>Spellcasting</h3><p className="sr-small">{magic.ability ? `${magic.ability} is your spellcasting ability. ` : ''}{magic.dc != null && `Save DC ${magic.dc}. `}{magic.attack != null && `Spell attack ${signed(magic.attack)}.`}</p><p className="sr-small">Cantrips can usually be cast without slots. Leveled spells spend a spell slot; ask the Spirit about preparation, components and resting.</p><dl className="sr-workbench-slots">{Object.entries(magic.slots || {}).map(([level,slot]) => <div key={level}><dt>Level {level} slots</dt><dd>{Math.max(0,(slot.total || 0)-(slot.used || 0))} / {slot.total || 0} available</dd></div>)}</dl><Records title="Cantrips" entries={magic.cantrips}/><Records title="Spells" entries={spells}/>{magic.note && <p className="sr-small">{magic.note}</p>}</section>}
      <section className="sr-workbench-section"><h3>Biography & appearance</h3>{[identity.description, identity.appearance, identity.backstory].filter(Boolean).map((text,i) => <p className="sr-workbench-prose" key={i}>{text}</p>)}{sheet.traits && <><Records title="Strengths" entries={sheet.traits.strengths}/><Records title="Weakness" entries={sheet.traits.weakness}/></>}{![identity.description,identity.appearance,identity.backstory].some(Boolean) && <p className="sr-small">Your story will grow with each adventure.</p>}</section>
    </div><aside><BuildAssistant realmId={realmId} build={{ sheet }} heading="Understand your character" context="Explain this character sheet to a new player. Do not change resources or claim to save choices." prompts={['What can my character do well?', 'How does my equipment work?', 'Explain my next combat turn']}/><p className="sr-footnote">Hit points, items and conditions update when an adventure action is resolved. Ask the Spirit about choices and progression.</p></aside></div>
  </div>
}
