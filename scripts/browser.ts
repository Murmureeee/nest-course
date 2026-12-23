import { existsSync } from 'node:fs'

import { chromium } from 'playwright-core'
export function openBrowser() {
  const candidates = [
    process.env['CHROME_PATH'],
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ]
  const executablePath = candidates.find((p): p is string => !!p && existsSync(p))
  if (!executablePath) throw new Error('请安装 Chrome 或设置 CHROME_PATH 指向浏览器可执行文件')
  return chromium.launch({ executablePath, headless: true })
}
