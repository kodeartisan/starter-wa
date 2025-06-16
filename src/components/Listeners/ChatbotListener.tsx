import { Action, Media, Message } from '@/constants'
import useWindowMessage from '@/hooks/useWindowMessage'
import db from '@/libs/db'
import wa from '@/libs/wa'
import parse from '@/utils/parse'
import { delay, generateRandomDelay } from '@/utils/util'
import React from 'react'

const ChatbotListener: React.FC = () => {
  // Hook to listen for messages sent from the inject-script
  useWindowMessage(async (event: MessageEvent) => {
    // Only process events with the NEW_MESSAGE action
    if (event.data.action !== Action.Window.NEW_MESSAGE) {
      return
    }

    const message = event.data.body
    // Ensure there is a message body to analyze
    if (!message || !message.body) {
      return
    }

    try {
      // 1. Fetch all enabled chatbot rules from the database
      const enabledRules = await db.chatbot.where({ enabled: 1 }).toArray()
      if (!enabledRules.length) {
        return
      }

      const messageBodyLower = message.body.toLowerCase()
      let matchedRule = null

      // 2. Find the first rule that matches the incoming message
      for (const rule of enabledRules) {
        // ++ START: MODIFIED - The entire matching logic is updated to support different match types.
        // It defaults to 'CONTAINS' for backward compatibility with older rules that don't have this field.
        const matchType = rule.matchType || 'CONTAINS'

        // Use Array.find() to check if any keyword in the rule matches the message based on the matchType.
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
        // ++ END: MODIFIED
      }

      // If no rule matches, do nothing
      if (!matchedRule) {
        return
      }

      // 3. Prepare and send the reply based on the matched rule
      const chatId = message.from
      // Add a random delay to avoid being detected as a bot
      await delay(generateRandomDelay(1000, 3000))

      switch (matchedRule.type) {
        case Message.TEXT: {
          const replyText = await parse.text(
            matchedRule.message as string,
            chatId,
          )
          await wa.send.text(chatId, replyText)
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

          await wa.send.file(chatId, mediaFile.file, {
            type: fileType,
            caption: caption,
          })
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
          await wa.send.poll(chatId, pollName, choices)
          break
        }
        default:
          console.warn(
            `Chatbot: Unsupported message type "${matchedRule.type}" for rule ID ${matchedRule.id}`,
          )
          break
      }
    } catch (error) {
      console.error('Error in Chatbot Listener:', error)
    }
  })

  // This component does not render any UI
  return null
}

export default ChatbotListener
