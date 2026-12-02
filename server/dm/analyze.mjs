// Runs the two-pass breakdown of one campaign and saves after every step, so a
// failure halfway through a long book resumes where it stopped instead of
// paying for the finished sections again.
import {
  ANALYST_SYSTEM, OUTLINE_PROMPT, OUTLINE_SCHEMA, CHAPTER_SCHEMA,
  chapterPrompt, checkOutline, checkChapter, assemblePackage,
} from './schema.mjs'

function addUsage(record, usage = {}) {
  record.usage.input += usage.input || 0
  record.usage.output += usage.output || 0
  record.usage.cacheRead += usage.cacheRead || 0
  record.usage.cacheWrite += usage.cacheWrite || 0
}

export async function analyzeCampaign({ store, id, ai }) {
  let record = store.read(id)
  const save = (changes) => { record = store.write({ ...record, ...changes }); return record }
  try {
    save({ status: 'analyzing', error: '' })

    if (!record.fileId) {
      save({ progress: { done: 0, total: 0, label: 'Sending the adventure to the AI' } })
      save({ fileId: await ai.uploadPdf(store.pdfPath(id), record.filename) })
    }

    if (!record.outline) {
      save({ progress: { done: 0, total: 0, label: 'Reading the whole adventure' } })
      const { value, usage } = await ai.json({
        fileId: record.fileId, system: ANALYST_SYSTEM, prompt: OUTLINE_PROMPT, schema: OUTLINE_SCHEMA,
      })
      const outline = checkOutline(value)
      addUsage(record, usage)
      save({ outline, chapters: outline.chapters.map(() => null) })
    }

    const total = record.outline.chapters.length
    for (let index = 0; index < total; index++) {
      if (record.chapters[index]) continue
      save({ progress: { done: index, total, label: `Breaking down "${record.outline.chapters[index].title}"` } })
      const { value, usage } = await ai.json({
        fileId: record.fileId, system: ANALYST_SYSTEM,
        prompt: chapterPrompt(record.outline, index), schema: CHAPTER_SCHEMA,
      })
      const chapters = [...record.chapters]
      chapters[index] = checkChapter(value)
      addUsage(record, usage)
      save({ chapters })
    }

    return save({
      status: 'ready',
      progress: { done: total, total, label: 'Ready' },
      package: assemblePackage({ id, outline: record.outline, chapters: record.chapters }),
    })
  } catch (error) {
    return save({ status: 'failed', error: error?.message || 'The breakdown stopped unexpectedly.' })
  }
}
