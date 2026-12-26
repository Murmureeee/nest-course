import { startUpload } from './upload.js'

const app = await startUpload(15174)
console.log('上传练习', (await app.getUrl()) + '/api/upload')
