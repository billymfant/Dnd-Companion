// A character keeps the same portrait, banner and palette at every level.
const illustrated = {
  'barbarian-1': ['bryn-ashmantle', 'ironvale', 'Militia defender', 'Bryn in an ash-red mantle with a greataxe on a burned training ground'],
  'barbarian-2': ['tova-reed', 'river', 'Trail guide and smuggler', 'Tova carrying a greataxe at a misty river ford'],
  'bard-1': ['lark-bellweather', 'river', 'Temple bard', 'Lark with a lute and teal traveling coat on a candlelit shrine porch'],
  'bard-2': ['pip-lantern', 'velvet', 'Streetwise performer', 'Pip in a plum coat carrying a lantern through a market alley'],
  'cleric-1': ['mara-dawnwell', 'dawn', 'Healer and warder', 'Mara in cream and blue vestments, carrying a mace beneath a shrine arch'],
  'cleric-2': ['orin-flint', 'flint', 'Field chaplain', 'Orin holding a mace and shield in a stone fort chapel'],
  'druid-1': ['fern-alder', 'copperlock', 'Field naturalist', 'Fern with a staff and green cloak in an alder grove'],
  'druid-2': ['rowan-moss', 'grove', 'Guardian of the grove', 'Rowan with a walking staff among moss-covered standing stones'],
  'fighter-1': ['mira-ironvale', 'ironvale', 'Front-line defender', 'Mira in chain mail and a red cloak, holding a sword and shield on a snowy bridge'],
  'fighter-2': ['dain-quickstep', 'flint', 'Ranged defender', 'Dain with a shortbow and blue-gray cloak in a snow-lined pine clearing'],
  'monk-1': ['sable-wind', 'nightglass', 'Mobile skirmisher', 'Sable holding a staff in black and purple robes on a windy rooftop'],
  'monk-2': ['iona-stone', 'clay', 'Protective sentinel', 'Iona in slate robes and a terracotta sash on mountain monastery steps'],
  'paladin-1': ['garran-oakshield', 'grove', 'Shield of the front line', 'Garran in armor with a wooden shield outside a timber fort'],
  'paladin-2': ['seren-bright', 'dawn', 'Diplomat and protector', 'Seren in a pale tabard with a sheathed sword at a sunlit town gate'],
  'ranger-1': ['kestrel-fen', 'reeds', 'Marsh scout', 'Kestrel holding a shortbow on a misty marsh boardwalk'],
  'ranger-2': ['asha-brook', 'river', 'Tracker and guide', 'Asha carrying a shortbow in a shallow mountain river'],
  'rogue-1': ['nim-copperlock', 'copperlock', 'Scout and rescuer', 'Nim in a green cloak with lockpicks and a shortbow beside a winter forest gate'],
  'rogue-2': ['vela-thread', 'velvet', 'Veteran scout', 'Vela with a wine-red sash and dagger in a torchlit stone corridor'],
  'sorcerer-1': ['ember-voss', 'ember', 'Arcane negotiator', 'Ember in a tailored red cloak with wisps of magic in a gathering hall'],
  'sorcerer-2': ['nessa-spark', 'storm', 'Magical distraction', 'Nessa in a storm-blue coat with sparks in a rain-slick alley'],
  'warlock-1': ['vale-nightglass', 'nightglass', 'Ranged spellcaster', 'Vale carrying a dark charm in a moonlit chapel'],
  'warlock-2': ['corin-ash', 'ash', 'Arcane investigator', 'Corin holding a journal in a crumbling stone study'],
  'wizard-1': ['elia-quill', 'quill', 'Battlefield control and shelter', 'Elia in indigo robes with her quarterstaff and spellbook in an ancient snowy ruin'],
  'wizard-2': ['tamsin-starling', 'starlight', 'Arcane scout', 'Tamsin with a quarterstaff and spellbook on a rooftop observatory'],
}

export function characterArt(id) {
  const key = typeof id === 'string' ? id.replace(/^winter-/, '') : ''
  if (!Object.hasOwn(illustrated, key)) return null
  const [folder, skin, role, alt] = illustrated[key]
  return { skin, role, alt, portrait: `/character-art/${folder}/portrait.webp`,
    banner: `/character-art/${folder}/banner.webp` }
}
