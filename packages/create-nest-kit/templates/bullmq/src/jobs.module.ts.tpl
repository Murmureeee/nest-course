import {
  Controller,
  Get,
  Injectable,
  Module,
  type OnModuleDestroy,
  Param,
  Post,
} from '@nestjs/common'
import { Queue, Worker } from 'bullmq'

import { connection } from './cache.module.js'

@Injectable()
class Jobs implements OnModuleDestroy {
  readonly queue = new Queue('tiny-service-jobs', {
    connection: { ...connection(), maxRetriesPerRequest: 1 },
  })
  private readonly worker = new Worker('tiny-service-jobs', async () => 'ok', {
    connection: connection(),
  })

  constructor() {
    this.queue.on('error', () => console.warn('队列暂不可用'))
    this.worker.on('error', () => console.warn('消费者连接暂不可用'))
  }

  async onModuleDestroy() {
    await this.worker.close()
    await this.queue.close()
  }
}

@Controller('jobs')
class JobsController {
  constructor(private readonly jobs: Jobs) {}

  @Post()
  async enqueue() {
    const job = await this.jobs.queue.add('ping', {}, { removeOnComplete: 50, removeOnFail: 50 })
    return { id: job.id }
  }

  @Get(':id')
  async status(@Param('id') id: string) {
    const job = await this.jobs.queue.getJob(id)
    return { state: job ? await job.getState() : 'unknown' }
  }
}

@Module({ controllers: [JobsController], providers: [Jobs] })
export class JobsModule {}
