// Every class the constellation planner can show, in the order the picker lists them.
//
// Class tables and one subclass per class follow the System Reference Document 5.2.1 by Wizards of
// the Coast LLC (https://www.dndbeyond.com/srd), licensed under CC-BY-4.0. The summaries are our
// own wording. The other subclasses are short summaries of the 2024 Player's Handbook.
import barbarian from './barbarian.js'
import bard from './bard.js'
import cleric from './cleric.js'
import druid from './druid.js'
import fighter from './fighter.js'
import monk from './monk.js'
import paladin from './paladin.js'
import ranger from './ranger.js'
import rogue from './rogue.js'
import sorcerer from './sorcerer.js'
import warlock from './warlock.js'
import wizard from './wizard.js'

export const CLASS_PATHS = Object.fromEntries([
  barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard,
].map((path) => [path.key, path]))

export const classPath = (key) => (Object.hasOwn(CLASS_PATHS, key ?? '') ? CLASS_PATHS[key] : null)
