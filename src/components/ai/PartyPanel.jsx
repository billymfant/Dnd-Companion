import { useState } from 'react'
import { ABILITIES, formatModifier, abilityModifier, SKILLS } from '../../lib/dnd.js'

export default function PartyPanel({ campaign, createHero }) {
  const me = campaign.members.find(m => m.id === campaign.memberId)
  const [selected, setSelected] = useState(me?.id)
  const member = campaign.members.find(m => m.id === selected) || me
  const character = member?.character
  const sheet = character?.sheet
  return <div className="qb-party">
    <div className="qb-section-top"><span className="qb-eyebrow">YOUR FELLOWSHIP</span><span className="qb-muted qb-small">{campaign.members.length} / 8</span></div>
    <div className="qb-roster">{campaign.members.map(m => <button key={m.id} aria-pressed={member?.id === m.id} onClick={() => setSelected(m.id)}><span className="qb-avatar">{m.character?.sheet.identity.avatarUrl ? <img src={m.character.sheet.identity.avatarUrl} alt="" /> : (m.character?.name || m.name).slice(0,1)}</span><span><strong>{m.character?.name || m.name}{m.id === campaign.memberId && <small> YOU</small>}</strong><small>{m.character ? `${m.character.sheet.identity.race} · ${m.character.sheet.class}` : 'Creating a hero'}</small></span>{m.character && <span className="qb-mini-hp">{m.character.sheet.hp.current}<small>/{m.character.sheet.hp.max}</small></span>}</button>)}</div>
    {!me?.character && campaign.phase === 'lobby' && <button className="qb-button qb-primary qb-wide qb-party-create" onClick={createHero}>Create your character <span>→</span></button>}
    {sheet && <section className="qb-sheet" aria-label={`${character.name} character sheet`}>
      <div className="qb-sheet-title"><span className="qb-eyebrow">LEVEL {sheet.level} · {sheet.class.toUpperCase()}</span><h3>{character.name}</h3></div>
      <div className="qb-sheet-stats"><div><strong>{sheet.hp.current}<small>/{sheet.hp.max}</small></strong><span>HIT POINTS</span></div><div><strong>{sheet.ac}</strong><span>ARMOR CLASS</span></div><div><strong>{sheet.speed}</strong><span>SPEED · FT</span></div></div>
      <div className="qb-abilities">{ABILITIES.map(a => <div key={a.key}><span>{a.label}</span><strong>{formatModifier(abilityModifier(sheet.abilities.scores[a.key]))}</strong><small>{sheet.abilities.scores[a.key]}</small></div>)}</div>
      <details><summary>Skills & features</summary><p>{Object.keys(sheet.proficiencies.skills).map(k => SKILLS.find(s => s.key === k)?.label || k).join(' · ')}</p>{sheet.features.map((f,i) => <p key={i}><strong>{f.name}</strong> — {f.desc}</p>)}</details>
      <details><summary>Inventory <span>{sheet.currency.gp} gold</span></summary><ul>{sheet.inventory.map(i => <li key={i.id}>{i.name}<small> ×{i.qty}</small></li>)}</ul></details>
      {sheet.spellcasting && <details><summary>Spellbook</summary><p>Spell choices are recorded. Spell effects are not automated in this first version.</p><pre>{JSON.stringify(sheet.spellcasting, null, 2)}</pre></details>}
    </section>}
  </div>
}
