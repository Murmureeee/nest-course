import { openLab } from '../lab.js'
import { Attachments } from './attachments.js'
import { Catalog } from './catalog.js'
import { Objects } from './objects.js'
import { exercise } from './scenario.js'

const lab = await openLab([Attachments], [Objects, Catalog])
try {
  await exercise(lab)
} finally {
  await lab.app.close()
}
