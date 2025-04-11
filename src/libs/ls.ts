import * as lemon from '@lemonsqueezy/lemonsqueezy.js'

lemon.lemonSqueezySetup({
  apiKey: process.env.PLASMO_PUBLIC_LEMON_SQUEEZY_API_KEY,
})

const lemonSqueezy = lemon

export default lemonSqueezy
