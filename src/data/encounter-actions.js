// Companion entries for encounter stat blocks already named in these campaigns.
// Match by campaign as similarly named creatures can have different rules.
const attack = (name, bonus, damage, damageType, extra = {}) => ({ name, bonus, damage, damageType, ...extra })
const ghoul = [attack('Bite', 2, '2d6+2', 'Piercing'),
  attack('Claws', 4, '2d4+2', 'Slashing', { dc: 10, ability: 'Constitution', saveSuccess: 'full', condition: 'Paralyzed', exemptElfUndead: true,
    notes: '2014 stat block. Paralysis lasts for up to 1 minute. Repeat the save at the end of each affected turn and clear the condition on a success. Elves and Undead skip the save.' })]
const skeleton = [attack('Shortsword', 4, '1d6+2', 'Piercing'), attack('Shortbow', 4, '1d6+2', 'Piercing')]
const kobold = [attack('Dagger', 4, '1d4+2', 'Piercing'), attack('Sling', 4, '1d4+2', 'Bludgeoning')]
const scimitar = attack('Scimitar', 3, '1d6+1', 'Slashing')
const goblin = [attack('Scimitar', 4, '1d6+2', 'Slashing'), attack('Shortbow', 4, '1d6+2', 'Piercing')]
const bandit = [scimitar, attack('Light crossbow', 3, '1d8+1', 'Piercing')]
const thug = [attack('Mace', 4, '1d6+2', 'Bludgeoning', { notes: 'Roll each attack separately. Apply Pack Tactics when it applies.' })]
const veteran = [attack('Longsword', 5, '1d8+3', 'Slashing'), attack('Shortsword', 5, '1d6+3', 'Piercing')]
const shadow = [attack('Strength Drain', 4, '2d6+2', 'Necrotic', { notes: 'Roll the 1d4 Strength reduction separately and update the character sheet.' })]

const campaigns = {
  'dues-for-the-dead': { ghoul, skeleton, kobold, zombie: [attack('Slam', 3, '1d6+1', 'Bludgeoning')] },
  'death-house': { ghoul, shadow, 'animated armor': [attack('Slam', 4, '1d6+2', 'Bludgeoning')] },
  'temple-of-the-dragonknights': { kobold, shadow, 'kobold cultist': [scimitar], cultist: [scimitar],
    quipper: [attack('Bite', 5, '1', 'Piercing')], 'winged kobold': [attack('Dagger', 5, '1d4+3', 'Piercing'), attack('Dropped rock', 5, '1d6+3', 'Bludgeoning')],
    piercer: [attack('Drop from 20 feet', 3, '2d6', 'Piercing', { notes: 'Enter the actual fall distance’s damage if it differs. On a miss, the piercer takes half the rolled damage.' })],
    'zombie (weakened)': [attack('Slam', 3, '1d4', 'Bludgeoning', { notes: 'Check Undead Fortitude when it drops to 0 HP.' })],
    'green dragon wyrmling': [attack('Bite', 4, '1d10+2', 'Piercing', { notes: 'After a hit, roll the poison component separately so you can apply each damage type.' }),
      attack('Bite poison (after a hit)', null, '1d6', 'Poison'),
      attack('Poison Breath', null, '6d6', 'Poison', { dc: 11, ability: 'Constitution', saveSuccess: 'half', notes: '15-foot cone. Check recharge on 5–6 before using it.' })],
  },
  'delian-tomb': { skeleton, goblin, 'goblin priest': goblin,
    boar: [attack('Tusk', 3, '1d6+1', 'Slashing'), attack('Charging tusk', 3, '2d6+1', 'Slashing', { notes: 'Use only after a straight charge of at least 20 feet. Resolve the prone effect from the stat block.' })],
    bugbear: [attack('Morningstar', 4, '2d8+2', 'Piercing'), attack('Morningstar against a surprised target', 4, '2d8+2d6+2', 'Piercing')] },
  'talisman-of-the-dark-sorrow': { bandit: [scimitar, attack('Dagger', 3, '1d4+1', 'Piercing')],
    'bandit leader': [attack('Greatsword', 4, '2d6+2', 'Slashing', { notes: 'Roll each of the leader’s two attacks separately.' })],
    'the warlock': [attack('Wand of Poison', 5, '1d6', 'Poison', { notes: 'Track wand charges at the table.' })] },
  'the-hangover': { bandit, 'smidgen bandit': bandit, 'sheriff anwan': veteran, 'sir dandeleone': veteran, 'sam and francis': thug, 'dandeleone’s associates': thug,
    ogre: [attack('Greatclub', 6, '2d8+4', 'Bludgeoning')], 'goblin (in the backpack)': [attack('Shortbow', 4, '1d6+2', 'Piercing')],
    'drake (only if free)': [attack('Scimitar', 5, '1d6+3', 'Slashing'), attack('Dagger', 5, '1d4+3', 'Piercing')] },
  'legends-of-faleroun': { 'καγκουρογκνόμ': [attack('Κατσαβίδι', 2, '1d4', 'Piercing')], 'χούλιγκαν': [attack('Σπρωξιά', 2, '1d4', 'Bludgeoning')],
    'γαύρο πιτ': [attack('Μπουνιά', 3, '1d4+1', 'Bludgeoning', { notes: 'Σημείωσε ποιον και πού χτύπησε: η σκιά το επαναλαμβάνει στον επόμενο γύρο.' }),
      attack('Η σκιά επαναλαμβάνει', null, '1d4+1', 'Bludgeoning', { notes: 'Χτυπάει όποιον στέκεται εκεί που χτύπησε ο Πιτ στον προηγούμενο γύρο, ακόμα και τον ίδιο τον Πιτ.' })],
    'ξάνος μιου': [attack('Κοντάρι από σκούπα', 3, '1d6', 'Bludgeoning')],
    'η τρελή του μπάτη': [attack('1 · Παντόφλα', 3, '1d4', 'Bludgeoning', { notes: 'Σε όποιον είναι πιο μακριά. Με λύσσα: +2 ζημιά.' }),
      attack('2 · Τσάντα', 3, '1d6', 'Bludgeoning', { notes: 'Σε όποιον είναι πιο κοντά. Με λύσσα: +2 ζημιά.' }),
      attack('3 · Στριγκλιά', null, '0', '', { dc: 11, ability: 'Wisdom', condition: 'Frightened', endsNextTurn: true, notes: 'Διάλεξε όλους όσοι την ακούν.' }),
      attack('4 · Σπάει το τζάμι', null, '1d4', 'Slashing', { dc: 10, ability: 'Dexterity', saveSuccess: 'none', notes: 'Διάλεξε όσους στέκονται δίπλα στη στάση.' }),
      attack('5 · Αγκαλιά', null, '0', '', { dc: 11, ability: 'Strength', condition: 'Grappled', notes: 'Ένας παίκτης στην τύχη. Του ψιθυρίζει κάτι αληθινό.' }),
      attack('6 · «Βάλε όπισθεν!»', null, '0', '', { notes: 'Ο τελευταίος που χτύπησε παίρνει πίσω όση ζημιά του έκανε. Διόρθωσε τα HP του με το χέρι.' })] },
  'frog-idol': { 'undead giant catfish': [attack('Bite damage', null, '2d8', '', { notes: 'Resolve the attack with the module’s rules first, then choose the creature that was bitten.' })],
    tentacle: [attack('Tentacle damage', null, '1d6', '', { notes: 'Resolve the hit with the module’s rules first.' }), attack('Constriction', null, '1d4', '')] },
  'winters-crest': {
    'winter elf brute': [attack('Blade', 4, '1d8+2', 'Slashing', { notes: 'Resolve each strike separately. Apply Pack Tactics and the module’s 0 HP rule when appropriate.' })],
    'winter elf archer': [attack('Bow', 4, '1d8+2', 'Piercing', { dc: 13, ability: 'Constitution', saveSuccess: 'full', condition: 'Poisoned', notes: 'Poison lasts one hour. On a failure by 5 or more, also apply Unconscious from the roster. Damage or a shake wakes the target.' }), attack('Shortsword', 4, '1d6+2', 'Piercing')],
    'winter elf arcanist': [attack('Club', 2, '1d4', 'Bludgeoning')],
    'the winter king': [attack('Staff', 9, '3d6+5', 'Bludgeoning'), attack('Winter’s Judgement', null, '4d8+4', 'Psychic', { dc: 16, ability: 'Wisdom', condition: 'Stunned', saveSuccess: 'none', notes: '60-foot cone. Check recharge on 5–6 before using it. Stun lasts up to one minute; a successful repeat save ends it at the end of an affected turn.' }),
      attack('First Frost', null, '10', 'Cold', { notes: 'Choose the creatures within 15 feet. This spends one legendary action.' })],
  },
}

export function encounterActions(campaignId, name) {
  const entries = Object.hasOwn(campaigns, campaignId) ? campaigns[campaignId] : null
  if (!entries || typeof name !== 'string') return []
  const key = name.toLowerCase().replace(/ \d+$/, '')
  return Object.hasOwn(entries, key) ? entries[key] : []
}
