import 'reflect-metadata'
import { Module } from '@nestjs/common'
import { DiscoveryModule, DiscoveryService, NestFactory, Reflector } from '@nestjs/core'

import { Channel } from './channels.js'
import { Local, Print } from './handlers.js'

const reflector = new Reflector()
console.log('Local 的标记', reflector.get(Channel, Local))
console.log('普通类的标记', reflector.get(Channel, class Plain {}))

if (process.argv.includes('--discover')) {
  const handlers = process.argv.includes('--omit') ? [Print] : [Print, Local]

  @Module({ imports: [DiscoveryModule], providers: handlers })
  class DemoModule {}

  const app = await NestFactory.createApplicationContext(DemoModule, { logger: false })
  try {
    const discovery = app.get(DiscoveryService)
    const providers = discovery.getProviders({ metadataKey: Channel.KEY })
    for (const provider of providers) {
      const name = discovery.getMetadataByDecorator(Channel, provider)
      console.log('容器里找到了', provider.name, '→', name)
    }
  } finally {
    await app.close()
  }
}
