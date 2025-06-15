// src/components/Tour/FirstTimeTour.tsx

// Import necessary components from Mantine core and other libraries.
import Modal from '@/components/Modal/Modal' // A custom modal component.
import { Icon } from '@iconify/react' // For using icons.
import {
  Box,
  Button,
  Center,
  Group,
  Progress,
  rem,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
// UI components from Mantine library.
import React, { useState } from 'react' // React hooks for state management.

// Define the component's props interface.
interface Props {
  opened: boolean // Controls whether the tour modal is visible.
  onClose: () => void // Callback function to close the modal upon completion.
}

/**
 * @description A component that provides an enhanced, visually engaging guided tour for first-time users.
 * It uses a modal to introduce all key features of the extension step-by-step.
 * The user must complete all steps before the modal can be closed.
 * @param {boolean} opened - Controls whether the tour modal is visible.
 * @param {function} onClose - Callback function to close the modal, called only upon completion.
 */
const FirstTimeTour: React.FC<Props> = ({ opened, onClose }) => {
  // State to keep track of the current step in the tour.
  const [activeStep, setActiveStep] = useState(0)

  // Define the content for each step of the tour.
  // This array now includes all major features of the application and the requested data privacy statement.
  const tourSteps = [
    {
      icon: 'tabler:sparkles',
      title: 'Welcome to Starter WA!',
      description:
        "Let's take a quick tour to see the key features that will boost your WhatsApp productivity. Use the buttons below to navigate.",
    },
    {
      icon: 'tabler:address-book',
      title: 'Contact Management (CRM)',
      description:
        'Manage your contacts with custom fields, labels, notes, and tasks. Click the "Contacts" icon in the sidebar to get started.',
    },
    {
      icon: 'tabler:sparkles',
      title: 'AI Assistant',
      description:
        'Supercharge your writing with AI. Rewrite messages to be more professional, friendly, or fix grammar mistakes directly in the message input.',
    },
    {
      icon: 'tabler:broadcast',
      title: 'Broadcast Messages',
      description:
        'Send personalized messages to multiple contacts or groups at once. Use Spintax and variables like {name} to avoid blocking.',
    },

    {
      icon: 'tabler:robot',
      title: 'Chatbot & Auto-Reply',
      description:
        'Set up automated replies based on keywords. Let the bot handle common questions while you are busy.',
    },
    {
      icon: 'tabler:history-toggle',
      title: 'Scheduled Status Updates',
      description:
        'Create and schedule your text, image, or video status updates. Plan your content in advance and let the app post it for you.',
    },
    {
      icon: 'tabler:message-circle-bolt',
      title: 'Quick Replies',
      description:
        'Create message templates for frequently sent replies. Send them with a single click from the "Quick Reply" page, saving you time.',
    },
    {
      icon: 'tabler:database-export',
      title: 'Export Tools',
      description:
        'Easily export contacts, chat lists, and group members into file formats like CSV or Excel from the "Export" tab.',
    },
    {
      icon: 'tabler:database-import',
      title: 'Backup & Restore',
      description:
        'Secure your data by creating local backups. Restore your settings, contacts, and message templates anytime so you never lose your data.',
    },
    {
      icon: 'tabler:message-circle-plus',
      title: 'Direct Chat',
      description:
        'Start a conversation with a new number without having to save it to your contacts first. Quick and efficient!',
    },
    {
      icon: 'tabler:eye',
      title: 'Privacy',
      description:
        'Enhance your privacy by blurring sensitive information like messages, names, and profile pictures from the "Privacy" tab.',
    },
    {
      icon: 'tabler:shield-lock',
      title: 'Your Data, Your Control',
      description:
        'All your data (contacts, messages, etc.) is stored only on your computer and is never sent to our servers. You have 100% control over your data.',
    },
  ]

  // Calculate the total number of steps and check if the tour is completed.
  const totalSteps = tourSteps.length
  const isCompleted = activeStep >= totalSteps

  // Navigation functions to go to the next or previous step.
  const nextStep = () =>
    setActiveStep((current) => (current < totalSteps ? current + 1 : current))
  const prevStep = () =>
    setActiveStep((current) => (current > 0 ? current - 1 : current))

  // Get the content for the current active step.
  const currentStep = tourSteps?.[activeStep]
  // Calculate the progress percentage for the progress bar.
  const progressPercentage = ((activeStep + 1) / totalSteps) * 100

  return (
    // The Modal component wraps the entire tour UI.
    // It can only be closed via the `onClose` callback when the tour is completed.
    <Modal
      opened={opened}
      onClose={isCompleted ? onClose : () => {}}
      w={600}
      withCloseButton={false}
      p="xl"
    >
      <Stack justify="space-between" h={380}>
        {/* Render the content for the active step if the tour is not completed. */}
        {!isCompleted && currentStep && (
          <Stack>
            <Center>
              <ThemeIcon size={rem(80)} radius="xl" variant="light">
                <Icon icon={currentStep.icon} fontSize={rem(48)} />
              </ThemeIcon>
            </Center>
            <Title order={2} ta="center" mt="lg">
              {currentStep.title}
            </Title>
            <Text ta="center" maw={450} mx="auto">
              {currentStep.description}
            </Text>
          </Stack>
        )}

        {/* Render the completion message when all steps are finished. */}
        {isCompleted && (
          <Center style={{ flex: 1 }}>
            <Stack align="center" gap="lg">
              <ThemeIcon size={rem(80)} radius="xl">
                <Icon icon="tabler:rocket" fontSize={rem(48)} />
              </ThemeIcon>
              <Title order={2}>You're All Set!</Title>
              <Text c="dimmed" ta="center">
                You've completed the tour. Feel free to explore all the
                features. If you need help, check out the FAQ page.
              </Text>
              <Button onClick={onClose} size="md" mt="md">
                Get Started
              </Button>
            </Stack>
          </Center>
        )}

        {/* Render the navigation controls and progress bar if the tour is not completed. */}
        {!isCompleted && (
          <Stack>
            <Group justify="flex-end" mt="md">
              <Button
                variant="default"
                onClick={prevStep}
                disabled={activeStep === 0}
              >
                Back
              </Button>
              {/* The "Next" button changes to "Finish" on the last step. */}
              {activeStep < totalSteps - 1 ? (
                <Button onClick={nextStep}>Next</Button>
              ) : (
                <Button onClick={nextStep} color="teal">
                  Finish
                </Button>
              )}
            </Group>
          </Stack>
        )}
      </Stack>
    </Modal>
  )
}

export default FirstTimeTour
