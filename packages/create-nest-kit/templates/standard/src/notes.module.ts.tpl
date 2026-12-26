import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  type OnModuleDestroy,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'
import { z } from 'zod'

import { PrismaClient } from './generated/prisma/client.js'

@Injectable()
class Database extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const connectionString = z
      .string()
      .startsWith('postgresql://')
      .parse(process.env['DATABASE_URL'])
    super({ adapter: new PrismaPg({ connectionString }) })
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}

const Note = z.object({ text: z.string().trim().min(1).max(500) })

@Controller('notes')
class NotesController {
  constructor(private readonly db: Database) {}

  @Post()
  create(@Body({ schema: Note }) data: z.output<typeof Note>) {
    return this.db.note.create({ data })
  }

  @Get(':id')
  async read(@Param('id', ParseUUIDPipe) id: string) {
    const note = await this.db.note.findUnique({ where: { id } })
    if (!note) throw new NotFoundException('找不到笔记')
    return note
  }
}

@Module({ controllers: [NotesController], providers: [Database] })
export class NotesModule {}
