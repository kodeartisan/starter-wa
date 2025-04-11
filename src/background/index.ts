import { Setting } from '@/constants'
import browser from '@/libs/browser'
import { storage } from '@/libs/storage'

browser.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await storage.set(Setting.LICENSE_KEY, null)
    browser.tab.openWa().then().catch(console.error)
  }
})
