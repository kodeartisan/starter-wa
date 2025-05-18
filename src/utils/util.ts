import { Action, Message } from '@/constants'
import { Window } from '@/constants/action'
import type { UseFormReturnType } from '@mantine/form'
import _ from 'lodash'

export async function delay(timeoutMs = 1000) {
  await new Promise((resolve) => setTimeout(resolve, timeoutMs))
}

export const generateRandomDelay = (min: number, max: number) => {
  // Calculate the range of multiples of 1000
  const minThousand = Math.ceil(min / 1000)
  const maxThousand = Math.floor(max / 1000)

  // Generate a random integer in that range and multiply by 1000
  const randomThousand =
    Math.floor(Math.random() * (maxThousand - minThousand + 1)) + minThousand

  return randomThousand * 1000
}

export const postMessage = (action: string, body: any = null) => {
  window.postMessage({
    action,
    body,
  })
}

export const showModalUpgrade = () => {
  postMessage(Action.Window.SHOW_MODAL_UPGRADE)
}

export const showModalMain = () => {
  postMessage(Action.Window.SHOW_MODAL_MAIN)
}

export const showModalActivation = () => {
  postMessage(Action.Window.SHOW_MODAL_ACTIVATION)
}

export const goToHistoryPage = () => {
  postMessage(Action.Window.GO_TO_HISTORY_PAGE)
}

export const getStoreId = () => {
  return process.env.PLASMO_PUBLIC_STORE_ID
}

export const truncate = (data: string, length: number = 30) => {
  return _.chain(data)
    .thru((str) => (str.length > length ? `${str.slice(0, length)}...` : str))
    .value()
}

export const formHasErrors = (
  form1: UseFormReturnType<any>,
  form2: UseFormReturnType<any>,
): boolean => {
  let hasError = false

  if (form1.validate().hasErrors) {
    hasError = true
  }

  if (form2.validate().hasErrors) {
    hasError = true
  }

  return hasError
}

export const resetForms = (
  form1: UseFormReturnType<any>,
  form2: UseFormReturnType<any>,
) => {
  form1.reset()
  form2.reset()
}

export const isGroup = (number: string) => {
  return number.includes('@g.us')
}

export const isPersonal = (number: string) => {
  return !number.includes('@g.us')
}

export const closePage = () => {
  postMessage(Window.CLOSE_PAGE)
}

export const isTypeMessageMedia = (type: string) => {
  return [Message.MEDIA, Message.IMAGE, Message.VIDEO, Message.FILE].includes(
    type,
  )
}

export const goToBroadcastHistory = () => {
  postMessage(Window.GO_TO_HISTORY_PAGE)
}
