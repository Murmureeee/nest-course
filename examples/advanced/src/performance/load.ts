import { check } from 'k6'
import exec from 'k6/execution'
import http from 'k6/http'

export const options = {
  vus: 8,
  iterations: 160,
  thresholds: { http_req_failed: ['rate==0'], checks: ['rate==1'] },
}

export default function () {
  const response = http.get(__ENV['COURSE_URL'] + '/api/tickets', {
    headers: {
      Authorization: 'Bearer ' + __ENV['COURSE_TOKEN'],
      'X-Tenant-Id': __ENV['COURSE_TENANT'] ?? '',
      'X-Request-Id': 'bench-' + exec.scenario.iterationInTest,
    },
    timeout: '5s',
  })
  const expected = __ENV['COURSE_EXPECTED'] === '21' ? 21 : 20
  check(response, {
    ['200 并读到 ' + expected + ' 张本团队工单']: (r) => {
      if (r.status !== 200) return false
      const rows = r.json()
      return (
        Array.isArray(rows) &&
        rows.length === expected &&
        rows.every(
          (row) =>
            typeof row === 'object' &&
            row !== null &&
            'tenantId' in row &&
            row['tenantId'] === __ENV['COURSE_EXPECTED_TENANT'],
        )
      )
    },
  })
}

interface Results {
  http_reqs: { values: { count: number; rate: number } }
  http_req_duration: { values: { 'p(95)': number } }
  http_req_failed: { values: { rate: number } }
  checks: { values: { rate: number } }
}

export function handleSummary({ metrics }: { metrics: Results }) {
  return {
    stdout: JSON.stringify({
      total: metrics.http_reqs.values.count,
      perSecond: metrics.http_reqs.values.rate,
      p95: metrics.http_req_duration.values['p(95)'],
      failed: metrics.http_req_failed.values.rate,
      passed: metrics.checks.values.rate,
    }),
  }
}
