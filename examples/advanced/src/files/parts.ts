import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'

import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  GetObjectCommand,
  ListPartsCommand,
  UploadPartCommand,
} from '@aws-sdk/client-s3'
import { z } from 'zod'

import { Bucket, Objects } from './objects.js'

const objects = new Objects()
const { client } = objects
const folder = new URL('../../.artifacts/', import.meta.url)
const note = new URL('parts.json', folder)
const Checkpoint = z.object({ id: z.uuid(), UploadId: z.string().min(1) })
// 两次启动都生成相同的文件。前一片 5 MiB，末片只有 4 字节。
const first = Buffer.alloc(5 * 1024 * 1024, 'a')
const last = Buffer.from('T-42')

async function pause() {
  const id = randomUUID()
  const Key = 'practice/parts/' + id
  const upload = await client.send(new CreateMultipartUploadCommand({ Bucket, Key }))
  const UploadId = z.string().min(1).parse(upload.UploadId)
  const target = { Bucket, Key, UploadId }
  try {
    await client.send(new UploadPartCommand({ ...target, PartNumber: 1, Body: first }))
    await mkdir(folder, { recursive: true })
    await writeFile(note, JSON.stringify({ id, UploadId }), { flag: 'wx' })
    console.log('第 1 片已上传，保存进度后退出')
  } catch (error) {
    await client.send(new AbortMultipartUploadCommand(target))
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error('还有上一次上传，请先用 --resume 继续，或用 --abort 取消')
    }
    throw error
  }
}

async function resume(abort: boolean) {
  const savedNote = await readFile(note, 'utf8').catch((error: unknown) => {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new Error('没有未完成的上传，请先执行 pnpm run parts')
    }
    throw error
  })
  const { id, UploadId } = Checkpoint.parse(JSON.parse(savedNote))
  const Key = 'practice/parts/' + id
  const target = { Bucket, Key, UploadId }
  const { Parts } = await client.send(new ListPartsCommand(target))
  console.log(
    '存储端已有分片',
    Parts?.map((part) => part.PartNumber),
  )
  if (abort) {
    await client.send(new AbortMultipartUploadCommand(target))
    await unlink(note)
    console.log('已取消本次上传')
    return
  }

  const parts = []
  for (const [index, Body] of [first, last].entries()) {
    const PartNumber = index + 1
    const saved = Parts?.find((part) => part.PartNumber === PartNumber)
    const current =
      saved ?? (await client.send(new UploadPartCommand({ ...target, PartNumber, Body })))
    console.log(saved ? '复用' : '上传', PartNumber)
    parts.push({ PartNumber, ETag: z.string().min(1).parse(current.ETag) })
  }
  await client.send(
    new CompleteMultipartUploadCommand({ ...target, MultipartUpload: { Parts: parts } }),
  )
  try {
    const file = await client.send(new GetObjectCommand({ Bucket, Key }))
    assert.ok(file.Body)
    const data = Buffer.from(await file.Body.transformToByteArray())
    assert.ok(data.equals(Buffer.concat([first, last])))
    console.log('合并后', data.length, '字节，内容一致')
  } finally {
    await objects.remove(Key)
    await unlink(note)
  }
}

try {
  await objects.prepare()
  if (process.argv.includes('--abort')) await resume(true)
  else if (process.argv.includes('--resume')) await resume(false)
  else await pause()
} finally {
  objects.onModuleDestroy()
}
