import { createApp } from './app.js'
import { AppConfigService } from './config/config.service.js'

const app = await createApp()
const config = app.get(AppConfigService)
const port = config.get('PORT')
const host = config.get('HOST')

await app.listen(port, host)
console.log(`${config.get('APP_NAME')} (${config.get('NODE_ENV')}) 已启动：${await app.getUrl()}`)
