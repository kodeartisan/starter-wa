// src/utils/chatbot.ts
import { Message } from '@/constants'
import db from '@/libs/db'
import wa from '@/libs/wa'
import parse from '@/utils/parse'
import { delay, generateRandomDelay } from '@/utils/util'
import type { MsgModel } from '@wppconnect/wa-js/dist/whatsapp'

const init = async (message: MsgModel) => {
  // Ensure there is a message body to analyze
  if (!message || !message.body) {
    return
  }
  console.log('message', message)
  try {
    // [MODIFIED] The query now correctly uses { enabled: 1 } to find active chatbot rules,
    // as the field is now an indexed number.
    const enabledRules = await db.chatbot.where({ enabled: 1 }).toArray()

    if (!enabledRules.length) {
      return
    }

    const messageBodyLower = message.body.toLowerCase()
    let matchedRule = null

    // 2. Find the first rule that matches the incoming message
    for (const rule of enabledRules) {
      const matchType = rule.matchType || 'CONTAINS'
      const foundKeyword = rule.keywords.find((keyword) => {
        const keywordLower = keyword.toLowerCase()
        switch (matchType) {
          case 'EXACT_MATCH':
            return messageBodyLower === keywordLower
          case 'STARTS_WITH':
            return messageBodyLower.startsWith(keywordLower)
          case 'CONTAINS':
          default:
            return messageBodyLower.includes(keywordLower)
        }
      })
      if (foundKeyword) {
        matchedRule = rule
        break // Use the first matched rule and stop searching
      }
    }

    // If no rule matches, do nothing
    if (!matchedRule) {
      return
    }

    // 3. Prepare and send the reply based on the matched rule
    const chatId = message.from.user

    // Apply a specified delay before sending, if configured in the rule.
    if (matchedRule.delay && matchedRule.delay > 0) {
      await delay(matchedRule.delay * 1000)
    }

    // Prepare options for sending the message, including the typing effect.
    const sendOptions: { delay?: number; caption?: string; type?: any } = {}
    if (matchedRule.isTyping) {
      // This 'delay' option in wppconnect simulates the "typing..." indicator.
      sendOptions.delay = generateRandomDelay(1000, 3000)
    }

    switch (matchedRule.type) {
      case Message.TEXT: {
        const replyText = await parse.text(
          matchedRule.message as string,
          chatId,
        )
        await wa.send.text(chatId, replyText, sendOptions)
        break
      }
      case Message.IMAGE:
      case Message.VIDEO:
      case Message.FILE: {
        const mediaFile = await db.media
          .where({ parentId: matchedRule.id, type: 'CHATBOT_REPLY' })
          .first()

        if (!mediaFile || !mediaFile.file) {
          console.error(
            `Chatbot: Media file not found for rule ID ${matchedRule.id}`,
          )
          return
        }
        const messageData = matchedRule.message as { caption?: string }
        const caption = await parse.text(messageData.caption || '', chatId)
        let fileType: 'image' | 'video' | 'document' = 'document'
        if (matchedRule.type === Message.IMAGE) fileType = 'image'
        if (matchedRule.type === Message.VIDEO) fileType = 'video'

        const finalOptions = {
          ...sendOptions,
          type: fileType,
          caption: caption,
        }
        await wa.send.file(chatId, mediaFile.file, finalOptions)
        break
      }
      case Message.LOCATION: {
        const locationData = matchedRule.message as {
          lat: string
          lng: string
          name?: string
          address?: string
          url?: string
        }
        await wa.send.location(chatId, { ...locationData })
        break
      }
      case Message.POLL: {
        const { name, choices } = matchedRule.message as {
          name: string
          choices: string[]
        }
        const pollName = await parse.text(name, chatId)
        await wa.send.poll(chatId, pollName, choices, sendOptions)
        break
      }
      default:
        console.warn(
          `Chatbot: Unsupported message type "${matchedRule.type}" for rule ID ${matchedRule.id}`,
        )
        break
    }
  } catch (error) {
    console.error('Error in Chatbot:', error)
  }
}

export default {
  init,
}
