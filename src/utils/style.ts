import appStyle from 'data-text:@/components/App.module.css'
import layoutStyle from 'data-text:@/components/Layout/LayoutPage.module.css'
import globalsStyle from 'data-text:@/styles/globals.css'
import coreStyle from 'data-text:@mantine/core/styles.css'
import dateStyle from 'data-text:@mantine/dates/styles.css'
import dropzoneStyle from 'data-text:@mantine/dropzone/styles.css'
import notificationStyle from 'data-text:@mantine/notifications/styles.css'
import tableStyle from 'data-text:mantine-datatable/styles.layer.css'

const styles = [
  coreStyle,
  dateStyle,
  dropzoneStyle,
  tableStyle,
  globalsStyle,
  layoutStyle,
  notificationStyle,
  appStyle,
]

const generate = () => {
  return styles.join('')
}

export default { generate }
