// src/background/index.ts
import { Setting } from '@/constants'
import browser from '@/libs/browser'
import { storage } from '@/libs/storage'

browser.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await onInstall()
  }
})

const onInstall = async () => {
  await storage.set(Setting.LICENSE_KEY, null)
  await storage.set(Setting.IS_FIRST_TIME, true)
  await storage.set(Setting.BLUR_PROFILE_PICTURES, false)
  await storage.set(Setting.BLUR_MESSAGES, false)
  await storage.set(Setting.BLUR_USER_GROUP_NAMES, false)
  await storage.set(Setting.BLUR_RECENT_MESSAGES, false)
  await storage.set(Setting.HAS_ACKNOWLEDGED_BROADCAST_WARNING, false)
  await storage.set(Setting.AI_PROVIDER, 'gemini')
  await storage.set(Setting.AI_MODEL, 'gemini-1.5-flash-002')
  await storage.set(Setting.CHATBOT_ENABLED, true)
  browser.tab.openWa().then().catch(console.error)
}
