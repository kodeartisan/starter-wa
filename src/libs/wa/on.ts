import { delay } from '@/utils/util'

export const ready = (callback = () => {}) => {
  const checkIsReady = setInterval(async () => {
    console.log('🔄🔄🔄🔄🔄')
    if (document.querySelector('#side')) {
      clearInterval(checkIsReady)
      require('@wppconnect/wa-js/dist/wppconnect-wa')
      await delay(200)
      console.log('✅✅✅✅✅')
      callback()
    }
  }, 1000)
}
