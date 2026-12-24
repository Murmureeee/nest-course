import 'reflect-metadata'

export function capture(_target: object, _key: string | symbol | undefined, _index: number): void {
  throw new Error('待实现 capture')
}
export function positions(_target: object): number[] {
  throw new Error('待实现 positions')
}
export function dependencies(_target: object): unknown[] {
  throw new Error('待实现 dependencies')
}
export function createDispatch(
  _source: { read(id: string): string | undefined },
  _send: (address: string) => void,
): (id: string) => boolean {
  throw new Error('待实现 createDispatch')
}
