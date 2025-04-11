import Browser from 'webextension-polyfill'
import browser, { type Tabs } from 'webextension-polyfill'

export async function getCurrentTab(): Promise<Tabs.Tab> {
  const queryOptions = { active: true, currentWindow: true }
  const [tab] = await browser.tabs.query(queryOptions)
  return tab
}

export async function getActiveTab(): Promise<Tabs.Tab> {
  const queryOptions = { active: true, currentWindow: true }
  const [tab] = await browser.tabs.query(queryOptions)
  return tab
}

export async function getTabs(): Promise<Tabs.Tab[]> {
  return new Promise(async (resolve, reject) => {
    try {
      const tabs = await browser.tabs.query({ currentWindow: true })
      const filteredTabs = tabs.filter(
        (tab) => !tab.url?.startsWith('chrome://'),
      )
      return resolve(filteredTabs)
    } catch (error) {
      reject(error)
    }
  })
}

export async function injectToActiveTab(paths: string[]) {
  if (paths.length === 0) return
}

export async function getTabByUrl(url: string): Promise<Tabs.Tab | null> {
  const queryOptions = { url: url }
  const tabs = await browser.tabs.query(queryOptions)
  return tabs.length > 0 ? tabs[0] : null
}

export async function duplicateTab(tab: Tabs.Tab) {
  const response = await getCurrentTab()
  await browser.tabs.duplicate(response.id!)
}

export async function muteTab(mute: boolean) {
  const response = await getCurrentTab()
  await browser.tabs.update(response.id!, { muted: mute })
}

export async function reloadTab() {
  await browser.tabs.reload()
}

export async function pinTab(pinned: boolean) {
  const response = await getCurrentTab()
  await browser.tabs.update(response.id!, { pinned })
}

export async function closeTab(tab: chrome.tabs.Tab) {
  await browser.tabs.remove(tab.id!)
}

export async function changeActiveTab(tabId: number): Promise<void> {
  await browser.tabs.update(tabId, { active: true })
}

export const openWa = async () => {
  await Browser.tabs.create({ url: 'https://web.whatsapp.com' })
}

export const reloadWa = async () => {
  const waTab = await getTabByUrl('https://web.whatsapp.com/')
  await Browser.tabs.reload(waTab.id)
}

export const toWa = async () => {
  const waTab = await getTabByUrl('https://web.whatsapp.com/')
  await Browser.tabs.update(waTab.id, { active: true })
}

export const reloadAndToWa = () => {
  reloadWa()
  toWa()
}

export const isWaTabActive = async (): Promise<boolean> => {
  const result = await getTabByUrl('https://web.whatsapp.com/')
  return result?.active
}

export const isWaTabAvailable = async (): Promise<boolean> => {
  const result = await getTabByUrl('https://web.whatsapp.com/')
  return !!result
}
