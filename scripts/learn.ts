import { readJournal, record, render, save } from './records.ts'
const [id, state = 'read', score, ...note] = process.argv.slice(2)
const journal = readJournal()
const updated = id
  ? record(journal, id, state, score === undefined ? 0 : Number(score), note.join(' '))
  : journal
save(updated)
console.log(render(updated))
