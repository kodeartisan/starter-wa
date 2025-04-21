import {
  Button,
  createTheme,
  FileInput,
  Menu,
  Modal,
  MultiSelect,
  NumberInput,
  Popover,
  Radio,
  Select,
  Switch,
  TagsInput,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { Notifications } from '@mantine/notifications'

const theme = createTheme({
  colors: {
    emerald: [
      '#f0fdf5',
      '#dcfce8',
      '#bbf7d1',
      '#86efad',
      '#4ade80',
      '#22c55e',
      '#16a34a',
      '#15803c',
      '#166533',
      '#14532b',
      '#052e14',
    ],
  },
  primaryColor: 'orange',
  cursorType: 'pointer',
  components: {
    Button: Button.extend({
      defaultProps: {},
    }),

    FileInput: FileInput.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    Menu: Menu.extend({ defaultProps: { withinPortal: false } }),
    Modal: Modal.extend({
      defaultProps: {
        size: 'xl',
        withCloseButton: false,
        withOverlay: false,
        withinPortal: false,
      },
    }),
    Notifications: Notifications.extend({
      defaultProps: { withinPortal: false, position: 'top-right' },
    }),
    NumberInput: NumberInput.extend({ defaultProps: { size: 'md' } }),
    MultiSelect: MultiSelect.extend({
      defaultProps: {
        size: 'md',
        comboboxProps: {
          withinPortal: false,
        },
      },
    }),
    Popover: Popover.extend({
      defaultProps: {
        withinPortal: false,
      },
    }),
    Radio: Radio.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    Select: Select.extend({
      defaultProps: {
        size: 'md',
        comboboxProps: {
          withinPortal: false,
        },
      },
    }),
    Switch: Switch.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    TagsInput: TagsInput.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    Text: Text.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    Textarea: Textarea.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    TextInput: TextInput.extend({
      defaultProps: {
        size: 'md',
      },
    }),
    Tooltip: Tooltip.extend({
      defaultProps: {
        position: 'left',
        withinPortal: false,
        withArrow: true,
      },
    }),
  },
})

export default theme
