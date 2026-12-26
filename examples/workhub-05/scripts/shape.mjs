import { Ajv2020 } from 'ajv/dist/2020.js'

const ajv = new Ajv2020()
const schema = {
  type: 'object',
  required: ['id', 'status'],
  properties: { id: { type: 'string' }, status: { const: 'in_progress' } },
}
for (const sample of [
  { id: 'one', status: 'in_progress' },
  { id: 'one', status: 'open' },
]) {
  console.log(ajv.validate(schema, sample), ajv.errorsText())
}
