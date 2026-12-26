import assert from 'node:assert/strict'

import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { ROOT_CONTEXT, SpanStatusCode, trace, type Span } from '@opentelemetry/api'
import {
  InMemorySpanExporter,
  type ReadableSpan,
  SimpleSpanProcessor,
  TracerProvider,
} from '@opentelemetry/sdk-trace'

function ms(span: ReadableSpan) {
  return span.duration[0] * 1000 + span.duration[1] / 1_000_000
}

@Injectable()
export class Traces implements OnModuleDestroy {
  readonly exporter = new InMemorySpanExporter()
  private readonly provider = new TracerProvider({
    spanProcessors: [new SimpleSpanProcessor({ exporter: this.exporter })],
  })
  readonly tracer = this.provider.getTracer('course-list')

  async part<T>(parent: Span, name: string, run: () => Promise<T>) {
    const span = this.tracer.startSpan(name, {}, trace.setSpan(ROOT_CONTEXT, parent))
    try {
      return await run()
    } catch (error) {
      span.setStatus({ code: SpanStatusCode.ERROR })
      throw error
    } finally {
      span.end()
    }
  }

  async sample(total: number) {
    await this.provider.forceFlush()
    const spans = this.exporter.getFinishedSpans()
    const requests = spans.filter((s) => s.name === 'tickets.list').sort((a, b) => ms(a) - ms(b))
    assert.equal(requests.length, total)
    const sample = requests[Math.ceil(total * 0.95) - 1]
    assert.ok(sample)
    const children = spans.filter(
      (s) => s.parentSpanContext?.spanId === sample.spanContext().spanId,
    )
    assert.equal(children.length, 2)
    console.log('慢请求样本', sample.attributes['request.id'], sample.spanContext().traceId)
    for (const span of [sample, ...children]) {
      console.log(span.name, ms(span).toFixed(2), 'ms')
    }
  }

  async onModuleDestroy() {
    await this.provider.shutdown()
  }
}
