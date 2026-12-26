const signal = AbortSignal.timeout(800)
try {
  const response = await fetch('http://127.0.0.1:3100/notify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tenantId: 'demo', count: 1 }),
    signal,
  })
  console.log(response.status)
} catch (error) {
  if (!signal.aborted) throw error
  console.log('本地等待超时')
}
