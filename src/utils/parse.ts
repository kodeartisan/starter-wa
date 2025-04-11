import wa from '@/libs/wa'
import _ from 'lodash'

const text = async (message: string, number: string) => {
  const chat = (await wa.chat.find(number)).data

  return _.chain(message)
    .thru((str) =>
      _.includes(str, '{name}') ? _.replace(str, '{name}', chat.name) : str,
    )
    .thru((str) =>
      _.includes(str, '{number}')
        ? _.replace(str, '{number}', chat.number)
        : str,
    )
    .value()
}

export default {
  text,
}
