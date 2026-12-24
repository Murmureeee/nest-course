import 'reflect-metadata'

function mark(value: unknown, context: ClassMethodDecoratorContext) {
  console.log('standard', typeof value, context.kind, context.name)
}
class Meter {
  @mark
  read(unit: string) {
    return unit
  }
}
console.log('metadata', Reflect.getMetadata('design:paramtypes', Meter.prototype, 'read'))
console.log(new Meter().read('ms'))
