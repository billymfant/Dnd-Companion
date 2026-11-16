export const fighter = (name = 'Rowan') => ({
  ruleset: '2014', raceKey: 'human', classKey: 'fighter', backgroundKey: 'soldier',
  abilities: { method: 'standard', base: { strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8 } },
  classSkills: ['athletics', 'perception'], raceSkills: [], identity: { name },
})
export const proposal = (patch = {}) => ({ narration: 'A lantern glows beyond the ancient gate. What do you do?', world: '', memory: 'The gate leads to a ruined watchtower.', check: null, encounter: [], rewards: [], quests: [], ...patch })
export class TestProvider {
  configured = true
  calls = []
  constructor(run = () => proposal()) { this.run = run }
  async generate(context) { this.calls.push(context); return this.run(context) }
}
