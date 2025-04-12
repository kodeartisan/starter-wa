import Alert from '@/components/Alert/Alert'
import LayoutPage from '@/components/Layout/LayoutPage'
import { Accordion, Text } from '@mantine/core'
import React from 'react'

const PageFaq: React.FC = () => {
  return (
    <LayoutPage>
      <Accordion>
        <Accordion.Item value="Where is my license key?">
          <Accordion.Control>Where is my license key?</Accordion.Control>
          <Accordion.Panel>
            You'll receive an email from Lemon Squeezy after making purchase.
            This email usually contains your purchase details, and the license
            key.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="How to cancel subscription?">
          <Accordion.Control>How to cancel subscription?</Accordion.Control>
          <Accordion.Panel>
            Go to "Profile", and finally click "My Subscription"
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="Is my data safe?">
          <Accordion.Control>Is my data safe?</Accordion.Control>
          <Accordion.Panel>
            Yes your data is safe, we does not collect, store, or share any
            personal data. We do not collect any information from your device
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="How can I get additional help and support?">
          <Accordion.Control>
            How can I get additional help and support?
          </Accordion.Control>
          <Accordion.Panel>
            Send us an email at extdotninja@gmail.com if you have any questions.
            We'll help you out.
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </LayoutPage>
  )
}

export default PageFaq
