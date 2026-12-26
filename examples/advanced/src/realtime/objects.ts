import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListBucketsCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { ConflictException, Injectable, type OnModuleDestroy } from '@nestjs/common'

const Bucket = 'course-attachments'

@Injectable()
export class Objects implements OnModuleDestroy {
  private readonly client = new S3Client({
    endpoint: 'http://127.0.0.1:59000',
    region: 'us-east-1',
    credentials: { accessKeyId: 'coursefiles', secretAccessKey: 'local_course_files' },
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
  })

  async prepare() {
    const { Buckets } = await this.client.send(new ListBucketsCommand({}))
    if (!Buckets?.some((b) => b.Name === Bucket)) {
      await this.client.send(new CreateBucketCommand({ Bucket }))
    }
  }

  upload(Key: string) {
    const put = new PutObjectCommand({ Bucket, Key, IfNoneMatch: '*' })
    return getSignedUrl(this.client, put, { expiresIn: 30 })
  }

  async check(Key: string) {
    try {
      const head = await this.client.send(new HeadObjectCommand({ Bucket, Key }))
      if (!head.ContentLength || head.ContentLength > 1024 * 1024) {
        throw new ConflictException('本次练习只接收 1 字节至 1 MiB 的附件')
      }
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
        throw new ConflictException('附件还没传好')
      }
      throw error
    }
  }

  download(Key: string) {
    const get = new GetObjectCommand({ Bucket, Key, ResponseContentDisposition: 'attachment' })
    return getSignedUrl(this.client, get, { expiresIn: 2 })
  }

  async remove(Key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket, Key }))
  }

  onModuleDestroy() {
    this.client.destroy()
  }
}
