import { randomUUID } from 'node:crypto'

import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import { z } from 'zod'

const NewBookmark = z.object({
  title: z.string().trim().min(1).max(80),
  url: z.url({ protocol: /^https?$/ }),
})
type Input = z.output<typeof NewBookmark>
type Bookmark = Input & { id: string }

@Controller('bookmarks')
export class BookmarksController {
  private readonly entries = new Map<string, Bookmark>()

  @Post()
  create(@Body({ schema: NewBookmark }) input: Input) {
    const entry = { id: randomUUID(), ...input }
    this.entries.set(entry.id, entry)
    return entry
  }

  @Get(':id')
  find(@Param('id', ParseUUIDPipe) id: string) {
    const entry = this.entries.get(id)
    if (!entry) throw new NotFoundException('书签不存在')
    return entry
  }
}
