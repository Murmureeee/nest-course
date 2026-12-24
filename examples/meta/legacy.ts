import 'reflect-metadata'

function mark(target: object, key: string | symbol, descriptor: PropertyDescriptor) {
  console.log('legacy', target.constructor.name, key, typeof descriptor.value)
}
function slot(_target: object, key: string | symbol | undefined, index: number) {
  console.log('parameter', key, index)
}
class Meter {
  @mark
  read(@slot unit: string) {
    return unit
  }
}
console.log('metadata', Reflect.getMetadata('design:paramtypes', Meter.prototype, 'read'))
console.log(new Meter().read('ms'))
