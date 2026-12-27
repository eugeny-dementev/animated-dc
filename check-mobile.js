// Run with Playwright CLI against an open Atlas tab. Each test uses isolated browser storage.
async page => {
  const context = await page.context().browser().newContext({
    viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  })
  try {
    // Emulate an installed WebKit viewport that subtracts the notch twice.
    await context.route('**/style.css*', async route => {
      const response = await route.fetch()
      const css = (await response.text())
        .replace('(display-mode: standalone)', 'all')
        .replace('--screen: 100dvh', '--screen: calc(100dvh - 59px)')
        .replace('env(safe-area-inset-top, 0px)', '59px')
        .replace('env(safe-area-inset-bottom, 0px)', '34px')
      await route.fulfill({ response, body: css })
    })
    await context.addInitScript(() => {
      const height = () => document.documentElement.clientHeight - 59
      Object.defineProperty(window, 'innerHeight', { get: height })
      Object.defineProperty(visualViewport, 'height', { get: height, configurable: true })
    })
    const test = await context.newPage()
    test.setDefaultTimeout(5000)
    await test.goto(page.url())
    await test.waitForSelector('#world .toggle:enabled')
    const tap = selector => test.locator(selector).tap()
    await tap('#language [lang=ru]')
    const checkShell = () => test.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      if (rect('header').top !== 59 || rect('nav').bottom !== 852 - 34 ||
          rect('main').bottom !== rect('nav').top || document.documentElement.scrollWidth > 393) {
        throw Error('Installed app does not fill the safe area')
      }
    })
    await checkShell()
    await tap('#libraryTab')
    await checkShell()
    await tap('#searchButton')
    await test.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { value: 420 })
      visualViewport.dispatchEvent(new Event('resize'))
      const results = document.querySelector('#results').getBoundingClientRect()
      if (results.bottom > 420 || results.height < 50) throw Error('Keyboard covers results')
    })
    await checkShell()
    await test.locator('#query').fill('Бэтмен: Тихо!')
    await tap('#results [data-jump="74"]')
    await tap('[data-open="74"]')
    await tap('#details [data-close]')
    await checkShell()
    return 'Standalone viewport, safe areas, navigation and search passed'
  } finally {
    await context.close()
  }
}
