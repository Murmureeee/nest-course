export class ListCounter {
  private ok = 0
  private rejected = 0

  record(status: number) {
    if (status === 200) this.ok++
    else this.rejected++
  }

  text() {
    return [
      '# HELP workhub_list_requests_total Completed ticket list requests by result.',
      '# TYPE workhub_list_requests_total counter',
      `workhub_list_requests_total{result="ok"} ${this.ok}`,
      `workhub_list_requests_total{result="rejected"} ${this.rejected}`,
      '',
    ].join('\n')
  }
}
