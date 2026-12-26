import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3ServiceException,
} from '@aws-sdk/client-s3'

import { Bucket, Objects } from './objects.js'

const objects = new Objects()
const { client } = objects
const Key = 'practice/' + randomUUID() + '/paper.txt'
try {
  await objects.prepare()
  await client.send(new PutObjectCommand({ Bucket, Key, Body: 'T-42', IfNoneMatch: '*' }))
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket, Key }))
    const file = await client.send(new GetObjectCommand({ Bucket, Key }))
    const body = await file.Body?.transformToString()
    assert.equal(head.ContentLength, 4)
    assert.equal(body, 'T-42')
    console.log('HEAD', head.ContentLength, '字节，GET', body)
    try {
      await client.send(new HeadObjectCommand({ Bucket, Key: Key + '.bak' }))
      assert.fail('另一个键不应该存在')
    } catch (error) {
      if (!(error instanceof S3ServiceException)) throw error
      assert.equal(error.$metadata.httpStatusCode, 404)
      console.log('换一个键再查', error.$metadata.httpStatusCode)
    }
  } finally {
    await objects.remove(Key)
  }
} finally {
  objects.onModuleDestroy()
}
