import { Action } from '@/constants'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'
import type { AxiosRequestConfig } from 'axios'

const useHttp = () => {
  const post = async (
    url: string,
    data?: any,
    config?: AxiosRequestConfig<any>,
  ) => {
    return await sendToBackgroundViaRelay({
      //@ts-ignore
      name: Action.App.HTTP,
      body: {
        url,
        method: 'POST',
        data,
        config,
      },
    })
  }
  const get = async (url: string, config?: AxiosRequestConfig<any>) => {
    return await sendToBackgroundViaRelay({
      //@ts-ignore
      name: Action.App.HTTP,
      body: {
        url,
        method: 'GET',
        config,
      },
    })
  }
  return {
    post,
    get,
  }
}

export default useHttp
