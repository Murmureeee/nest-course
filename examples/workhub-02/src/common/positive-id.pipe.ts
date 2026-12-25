import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common'

const POSITIVE_INT = /^[1-9][0-9]*$/

@Injectable()
export class PositiveIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!POSITIVE_INT.test(value) || !Number.isSafeInteger(Number(value))) {
      throw new BadRequestException(`无效编号 "${value}"，编号必须是无前导零的正整数`)
    }
    return value
  }
}
