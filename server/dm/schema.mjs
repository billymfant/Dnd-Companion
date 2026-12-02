// Campaign breakdown contract for the DM Helper.
//
// The AI reads an adventure PDF in two passes: one outline for the whole book,
// then one detailed pass per chapter. Everything here is pure (no network, no
// disk) so it can be unit-tested and shared by the server and its tests.

const str = { type: 'string' }
const int = { type: 'integer' }
const optionalInt = { type: ['integer', 'null'] }
const strings = { type: 'array', items: str }
const object = (properties) => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
})

export const SCENE_KINDS = ['social', 'exploration', 'combat', 'puzzle', 'travel', 'rest', 'mixed']

export const OUTLINE_SCHEMA = object({
  title: str,
  credit: str,
  ruleset: str,
  level_min: int,
  level_max: int,
  party_size: str,
  estimated_sessions: str,
  overview: str,
  how_it_flows: str,
  hooks: strings,
  prep_checklist: strings,
  watch_outs: strings,
  npcs: {
    type: 'array',
    items: object({
      name: str,
      role: str,
      wants: str,
      personality: str,
      voice_tip: str,
      secret: str,
      first_page: int,
      reward: str,
      interactions: { type: 'array', items: object({
        label: str, result: str, destinationTitle: str, suggested: { type: 'boolean' },
      }) },
    }),
  },
  chapters: {
    type: 'array',
    items: object({ title: str, page_start: int, page_end: int, summary: str }),
  },
})

export const CHAPTER_SCHEMA = object({
  scenes: {
    type: 'array',
    items: object({
      title: str,
      kind: { type: 'string', enum: SCENE_KINDS },
      page_start: int,
      page_end: int,
      summary: str,
      read_aloud: str,
      dm_notes: str,
      npcs: strings,
      encounters: {
        type: 'array',
        items: object({
          name: str, creatures: str, tactics: str, difficulty: str, page: int,
          roster: { type: 'array', items: object({
            name: str, count: int, hp: optionalInt, ac: optionalInt, initiativeModifier: optionalInt,
            tactics: str, traits: str, approaches: str, loot: str, page: int,
          }) },
        }),
      },
      checks: {
        type: 'array',
        items: object({ when: str, check: str, dc: str, on_success: str, on_failure: str }),
      },
      clues: strings,
      rewards: strings,
      if_players: {
        type: 'array',
        items: object({ situation: str, response: str }),
      },
      leads_to: {
        type: 'array',
        items: object({ title: str, when: str }),
      },
      dm_tip: str,
    }),
  },
})

export const ANALYST_SYSTEM = `You prepare published tabletop adventures for a first-time Dungeon Master who will run them in person for friends.

Work only from the attached adventure. When the book is silent, say so or leave the field empty; never invent plot, names, numbers or page references. Page numbers are PDF page numbers, where the first page of the file is 1.

Write for someone who has never run a game: plain words, short sentences, and a rule's name the first time it matters (for example "a Wisdom (Perception) check"). Keep the DM's secrets in DM fields only; read_aloud text must be safe to read to players.`

export const OUTLINE_PROMPT = `Read the whole adventure and return its outline.

- overview: what the story is about, in three or four short paragraphs.
- how_it_flows: beginning, middle and end as the DM will experience them, including which parts are optional.
- hooks: ways to get the characters involved, from the book.
- prep_checklist: what the DM should do before the first session (things to read twice, stat blocks to have ready, maps or handouts to print, decisions to make in advance).
- watch_outs: places where a new DM is likely to get stuck or where the adventure can stall, each with a one-line way through.
- npcs: every named character who matters, with what they want and one concrete tip for voicing them. Put hidden motives in "secret" and leave it empty if there is none.
- For each NPC, supply short player approaches in "interactions" with consequence and exact destination title when the source gives one. Use an empty title for no linked scene. Mark an inferred DM option "suggested": true and keep it consistent with the source. In "reward", distinguish stated treasure, a loan or clue, and no reward specified. Do not invent loot.
- chapters: split the book into sections the DM runs one after another, with exact PDF page ranges that together cover all adventure content. A short adventure (roughly 15 pages or fewer) is a single chapter. No chapter may span more than 40 pages; split longer ones into parts. Leave out covers, credits, licence pages and appendices that only hold stat blocks.
- level_min and level_max: the character levels the book recommends; use 0 for both if it does not say.`

export function chapterPrompt(outline, index) {
  const chapter = outline.chapters[index]
  const roster = outline.npcs.map((npc) => npc.name).join(', ') || 'none listed'
  const all = outline.chapters.map((c, i) => `${i + 1}. ${c.title} (pages ${c.page_start}-${c.page_end})`).join('\n')
  return `Break down one section of this adventure into the scenes a DM runs at the table.

Section ${index + 1} of ${outline.chapters.length}: "${chapter.title}", PDF pages ${chapter.page_start}-${chapter.page_end}.

All sections, for context:
${all}

Named characters already identified: ${roster}.

A scene is one situation in one place: a conversation, a room or area, a fight, a puzzle, a stretch of travel. For each scene in this section, in play order:

- summary: what happens and why it matters, in two or three sentences.
- read_aloud: the text to read to players when the scene opens. Use the book's boxed text where it has some. Otherwise write two to four sentences of description from what the book says, with no secrets in it.
- dm_notes: what the DM needs to know that players do not, and how to run the scene step by step.
- npcs: names of the characters present, spelled as in the list above when they are on it.
- encounters: each fight or hazard, with the creatures and their numbers, how they behave, and how dangerous it is for the recommended party. "page" is where the stat block or encounter text is; use 0 if unknown.
- Use "roster" for fixed enemy groups with source-confirmed counts. Use an empty roster for variable, unknown, or mixed fixed-and-variable groups, and preserve the original count guidance in "creatures". Include sourced HP, AC, and initiative modifier (or Dexterity modifier if no initiative is printed). Use null for unknown statistics. Include a short combat reference, ways to interact with each enemy, and drop information. If the source names no drop, say so and do not invent one. Distinguish your tactical suggestions from adventure canon.
- checks: each roll the book calls for, with the DC as written ("15", or "none given").
- clues and rewards: information and treasure the characters can gain here.
- if_players: three to five likely things players try, including one unexpected one, and how to respond without stopping the game.
- leads_to: where play can go next. Use the exact title of another scene in this section when it is one, or the section title from the list above when play moves on.
- dm_tip: one piece of advice for a first-time DM specific to this scene.

Cover every page of the section. Do not include scenes from other sections.`
}

export const COACH_SYSTEM = `You sit beside a first-time Dungeon Master during a live game with friends. They glance at your answer between sentences, so answer the question they asked, in the order they will use it.

Lead with what to say or do right now. Add the rule only if one applies, named plainly with the number to roll against. Stay under 150 words unless they ask for more. Use short paragraphs or a few bullets; no preamble, no recap of the question.

You are given the adventure's breakdown and the current scene. Stay consistent with them. When the adventure does not cover something, say "the adventure doesn't say" and then offer one improvised option clearly marked as your suggestion. Rules are D&D 5th edition unless the campaign notes say otherwise; if you are unsure of a rule, say so and give a fair ruling the DM can make on the spot.`

const slug = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item'
const norm = (text) => String(text || '').trim().toLowerCase()

export function checkOutline(outline) {
  if (!outline || typeof outline !== 'object') throw new Error('The outline came back empty.')
  if (typeof outline.title !== 'string' || !outline.title.trim()) throw new Error('The outline has no title.')
  if (!Array.isArray(outline.chapters) || !outline.chapters.length) throw new Error('The outline has no sections.')
  if (outline.chapters.length > 60) throw new Error('The outline has too many sections to process.')
  for (const chapter of outline.chapters) {
    if (!Number.isInteger(chapter.page_start) || !Number.isInteger(chapter.page_end) ||
      chapter.page_start < 1 || chapter.page_end < chapter.page_start) {
      throw new Error(`Section "${chapter.title}" has an invalid page range.`)
    }
  }
  if (!Array.isArray(outline.npcs)) throw new Error('The outline has no character list.')
  return outline
}

export function checkChapter(detail) {
  if (!detail || !Array.isArray(detail.scenes) || !detail.scenes.length) {
    throw new Error('A section came back with no scenes.')
  }
  return detail
}

// Turns the raw outline plus per-chapter details into the package the app uses:
// stable ids, a flat scene list, and "leads to" links resolved to scene ids.
export function assemblePackage({ id, outline, chapters }) {
  const usedNpcIds = new Set()
  const npcs = outline.npcs.map((npc) => {
    let npcId = slug(npc.name)
    while (usedNpcIds.has(npcId)) npcId += '-2'
    usedNpcIds.add(npcId)
    return { id: npcId, ...npc }
  })
  const npcByName = new Map(npcs.map((npc) => [norm(npc.name), npc.id]))

  const scenes = []
  const chapterList = outline.chapters.map((chapter, ci) => {
    const chapterId = `c${ci + 1}`
    const sceneIds = (chapters[ci]?.scenes || []).map((scene, si) => {
      const sceneId = `${chapterId}-s${si + 1}`
      scenes.push({
        ...scene,
        id: sceneId,
        chapterId,
        npcIds: scene.npcs.map((name) => npcByName.get(norm(name))).filter(Boolean),
      })
      return sceneId
    })
    return { id: chapterId, ...chapter, sceneIds }
  })

  const firstSceneOfChapter = new Map(chapterList.filter((c) => c.sceneIds.length).map((c) => [norm(c.title), c.sceneIds[0]]))
  for (const scene of scenes) {
    const siblings = scenes.filter((other) => other.chapterId === scene.chapterId && other.id !== scene.id)
    scene.leads_to = scene.leads_to.map((link) => {
      const wanted = norm(link.title)
      const target = siblings.find((other) => norm(other.title) === wanted)?.id ||
        scenes.find((other) => other.id !== scene.id && norm(other.title) === wanted)?.id ||
        firstSceneOfChapter.get(wanted) || null
      return { ...link, sceneId: target === scene.id ? null : target }
    })
  }

  const { chapters: _outlineChapters, npcs: _outlineNpcs, ...overview } = outline
  return { id, version: 1, ...overview, npcs, chapters: chapterList, scenes }
}

// The stable part of every at-the-table question: campaign-level facts only.
export function coachCampaignContext(pkg) {
  return JSON.stringify({
    title: pkg.title,
    ruleset: pkg.ruleset,
    levels: [pkg.level_min, pkg.level_max],
    overview: pkg.overview,
    how_it_flows: pkg.how_it_flows,
    npcs: pkg.npcs.map(({ id: _id, ...npc }) => npc),
    sections: pkg.chapters.map((chapter) => ({
      title: chapter.title,
      summary: chapter.summary,
      scenes: chapter.sceneIds.map((sceneId) => pkg.scenes.find((scene) => scene.id === sceneId).title),
    })),
  })
}

const clip = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '')

export function coachQuestion({ pkg, sceneId, question, notes, party }) {
  if (typeof question !== 'string' || !question.trim() || question.length > 2000) {
    throw new Error('Ask a question of 1 to 2,000 characters.')
  }
  const scene = pkg.scenes.find((entry) => entry.id === sceneId)
  const { id: _id, chapterId: _chapterId, npcIds: _npcIds, ...sceneData } = scene || {}
  const heroes = (Array.isArray(party) ? party : []).slice(0, 10)
    .map((hero) => `${clip(hero.name, 60)} (level ${Number(hero.level) || '?'} ${clip(hero.className, 30)})`)
  return [
    scene ? `Current scene:\n${JSON.stringify(sceneData)}` : 'The DM is looking at the adventure overview, not a specific scene.',
    heroes.length ? `Party: ${heroes.join(', ')}.` : '',
    clip(notes, 4000).trim() ? `DM's session notes so far:\n${clip(notes, 4000).trim()}` : '',
    `Question from the DM:\n${question.trim()}`,
  ].filter(Boolean).join('\n\n')
}
