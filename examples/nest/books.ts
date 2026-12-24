import {
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common'
import type { FastifyReply } from 'fastify'
import { z } from 'zod'

import { Actor, Editor, mark } from './access.js'
import { BookNumber, type Clean, Form } from './validation.js'

export const PublicBook = z.object({ id: z.number().int().positive(), title: z.string().min(1) })
// #region shelf
@Injectable()
export class Shelf {
  private readonly rows = [{ id: 1, title: 'Node', owner: 'internal-only' }]
  find(id: number) {
    return this.rows.find((row) => row.id === id)
  }
  add(title: string, owner: string) {
    if (this.rows.some((row) => row.title === title)) throw new ConflictException()
    const book = { id: this.rows.length + 1, title, owner }
    this.rows.push(book)
    return book
  }
}
@Module({ providers: [Shelf], exports: [Shelf] })
export class Storage {}
// #endregion shelf

@Controller('api/v1/books')
export class Books {
  constructor(private readonly shelf: Shelf) {}
  // #region read
  @Get(':id')
  read(@Param('id', BookNumber) id: number, @Query('case') style?: string) {
    mark('controller')
    const row = this.shelf.find(id)
    if (!row) throw new NotFoundException()
    const title = style === 'upper' ? row.title.toUpperCase() : row.title
    return PublicBook.parse({ ...row, title })
  }
  // #endregion read
  // #region post
  @Post()
  @UseGuards(Editor)
  add(
    @Body({ schema: Form }) input: Clean,
    @Actor() actor: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    mark('controller')
    const row = this.shelf.add(input.title, actor)
    reply.header('Location', '/api/v1/books/' + row.id)
    return PublicBook.parse(row)
  }
  // #endregion post
}
@Module({ imports: [Storage], controllers: [Books] })
export class BooksModule {}
