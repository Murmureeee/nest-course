export type Token = string | symbol | (new () => object)
export interface Provider {
  token: Token
  deps: Token[]
  build: (...args: unknown[]) => unknown
  // 仅独立考核使用
  transient?: boolean
}
export interface Container {
  resolve(token: Token): unknown
}
export function createContainer(_providers: Provider[]): Container {
  throw new Error('待实现 createContainer')
}
