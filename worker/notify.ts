import type { Env } from './index'

/**
 * Tells the shop on Telegram about every order it was not told about yet. The customer's details stay out of the message.
 * When Telegram fails, the orders stay marked as "not told" and the timer in wrangler.jsonc tries again.
 */
export async function tellShop(env: Env) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    console.warn('Telegram is not set up: the shop is not told about new orders')
    return
  }
  // Marked first, so two orders at the same moment do not tell the shop twice.
  const mark = `${new Date().toISOString()} ${crypto.randomUUID()}`
  const { results } = await env.DB.prepare('UPDATE inquiries SET told_at = ? WHERE told_at IS NULL RETURNING id').bind(mark).all()
  const count = results.length
  if (!count) return
  const text = count === 1 ? 'አዲስ ትዕዛዝ በድረ ገጹ ደርሷል።\nA new order came in on the website.' : `${count} አዲስ ትዕዛዞች በድረ ገጹ ደርሰዋል።\n${count} new orders came in on the website.`
  if (!(await say(env, `${text}\n${env.SITE_URL}/admin/orders`))) await env.DB.prepare('UPDATE inquiries SET told_at = NULL WHERE told_at = ?').bind(mark).run()
}

/** The form is closed until tomorrow. This is far more than a normal day, so somebody should look. */
export const tellFull = (env: Env, most: number) =>
  say(env, `ዛሬ ${most} ትዕዛዞች ደርሰዋል፤ ቅጹ እስከ ነገ ተዘግቷል። እባክዎ ያረጋግጡ።\n${most} orders came in today, so the order form is closed until tomorrow. Please check them.`)

async function say(env: Env, text: string) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false
  try {
    const answer = await fetch(`${env.TELEGRAM_API ?? 'https://api.telegram.org'}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text }),
      signal: AbortSignal.timeout(8000),
    })
    if (!answer.ok) console.error(`Telegram answered ${answer.status}`)
    return answer.ok
  } catch {
    // The error text can hold the address with the secret token, so it is not written down.
    console.error('Telegram could not be reached')
    return false
  }
}
