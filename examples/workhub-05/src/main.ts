import { createApp } from './app.js'
import { log } from './common/log.js'
import { shutdown } from './common/shutdown.js'
import { AppConfigService } from './config/config.service.js'

const app = await createApp()
const config = app.get(AppConfigService)
const port = config.get('PORT')
const host = config.get('HOST')

await app.listen(port, host)
log.info({ event: 'listening', url: await app.getUrl() })

function stop() {
  void shutdown(app).catch(() => {
    log.error({ event: 'shutdown.failed' })
    process.exitCode = 1
  })
}

process.once('SIGTERM', stop)
process.once('SIGINT', stop)
