export interface Writer {
  write(): string
}
export class Log implements Writer {
  write() {
    return 'logged'
  }
}
export const LOG = Symbol('log')
