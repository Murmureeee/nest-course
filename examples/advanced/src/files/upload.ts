import 'reflect-metadata'
import multipart from '@fastify/multipart'
import {
  BadRequestException,
  Controller,
  Module,
  PayloadTooLargeException,
  Post,
  Req,
  UnsupportedMediaTypeException,
} from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'
import type { FastifyRequest } from 'fastify'

const maxBytes = 1024

@Controller('api')
class Upload {
  @Post('upload')
  async receive(@Req() request: FastifyRequest) {
    if (!request.isMultipart()) throw new UnsupportedMediaTypeException('请用 multipart/form-data')
    let result: { name: string; bytes: number } | undefined
    try {
      for await (const part of request.parts()) {
        if (part.type !== 'file') continue
        const bytes = await part.toBuffer()
        if (part.fieldname !== 'file' || !bytes.length)
          throw new BadRequestException('请用 file 上传一个非空文件')
        result = { name: part.filename, bytes: bytes.length }
      }
    } catch (error) {
      const { RequestFileTooLargeError, FilesLimitError, FieldsLimitError } =
        request.server.multipartErrors
      if (error instanceof FieldsLimitError) throw new PayloadTooLargeException('普通字段最多两个')
      if (error instanceof RequestFileTooLargeError || error instanceof FilesLimitError) {
        throw new PayloadTooLargeException(`只能传一个不超过 ${maxBytes} 字节的文件`)
      }
      throw error
    }
    if (!result) throw new BadRequestException('请用 file 选择文件')
    return result
  }
}

@Module({ controllers: [Upload] })
class UploadModule {}

export async function startUpload(port: number) {
  const app = await NestFactory.create<NestFastifyApplication>(UploadModule, new FastifyAdapter(), {
    logger: false,
  })
  await app.register(multipart, { limits: { files: 1, fileSize: maxBytes, fields: 2 } })
  await app.listen(port, '127.0.0.1')
  return app
}
