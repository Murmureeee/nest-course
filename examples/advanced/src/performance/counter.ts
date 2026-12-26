export class ListCounter {
  private ok = 0
  private rejected = 0
  private other = 0

  record(status: number) {
    if (status === 200) this.ok++
    else if (status === 401 || status === 403) this.rejected++
    else this.other++
  }

  text() {
    return [
      '# HELP workhub_list_requests_total Completed ticket list requests by result.',
      '# TYPE workhub_list_requests_total counter',
      `workhub_list_requests_total{result="ok"} ${this.ok}`,
      `workhub_list_requests_total{result="rejected"} ${this.rejected}`,
      `workhub_list_requests_total{result="other"} ${this.other}`,
      '',
    ].join('\n')
  }
}
