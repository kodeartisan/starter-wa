import { Setting } from '@/constants'
import http from '@/libs/http'
import { storage } from '@/libs/storage'
import { response } from '@/utils/response'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import type { PlasmoMessaging } from '@plasmohq/messaging'
import { generateText } from 'ai'
import _ from 'lodash'

const handler: PlasmoMessaging.MessageHandler = async (req, res) => {
  try {
    const provider = await storage.get(Setting.AI_PROVIDER)
    const modelName = await storage.get(Setting.AI_MODEL)
    const apiKey = await storage.get(Setting.AI_KEY)
    console.log('provider', provider)
    console.log('modelName', modelName)
    console.log('apiKey', apiKey)

    if (_.isEmpty(apiKey)) {
      throw new Error('API Key is not set. Please set it in the AI Settings.')
    }

    const { prompt, message, system } = req.body
    // Instantiate the Google AI client
    const google = createGoogleGenerativeAI({
      apiKey,
    })
    // Call the AI model to generate text
    const { text } = await generateText({
      model: google(modelName),
      // System prompt to define the AI's role
      system: '',

      prompt: `${prompt}: "${message}"`,
    })
    return res.send(response.success(text))
  } catch (error) {
    return res.send(
      response.error(
        error.message || 'An unknown error occurred while contacting the AI.',
      ),
    )
  }
}

export default handler
