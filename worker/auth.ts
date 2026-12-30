// The one door to everything under /api/admin.
import { createMiddleware } from 'hono/factory'
import { createRemoteJWKSet, errors, jwtVerify } from 'jose'
import type { Me } from '../src/admin/types'
import type { Env } from './index'
import { fromOurSite } from './origin'

/** The public keys of Cloudflare Access. Kept between requests, and fetched again by itself when they change. */
let keys: { from: string; get: ReturnType<typeof createRemoteJWKSet> } | undefined

/**
 * Who is asking, or null. Cloudflare Access asks people for a code by email and adds a signed token to every request.
 * The token is checked here again, so nobody gets in when Access is switched off or gone around.
 */
async function whoIs(env: Env, request: Request): Promise<Me | null> {
  const { hostname } = new URL(request.url)
  const onThisComputer = hostname === 'localhost' || hostname === '127.0.0.1'
  if (env.ACCESS_TEAM && env.ACCESS_AUD) {
    const token = request.headers.get('Cf-Access-Jwt-Assertion')
    if (!token) return null
    const team = `https://${env.ACCESS_TEAM}.cloudflareaccess.com`
    const from = (onThisComputer && env.ACCESS_CERTS) || `${team}/cdn-cgi/access/certs`
    if (keys?.from !== from) keys = { from, get: createRemoteJWKSet(new URL(from)) }
    try {
      const { payload } = await jwtVerify(token, keys.get, { issuer: team, audience: env.ACCESS_AUD, algorithms: ['RS256'], requiredClaims: ['exp', 'email'] })
      return typeof payload.email === 'string' && payload.email ? { email: payload.email, local: false } : null
    } catch (error) {
      // A bad token: log in again. Cloudflare's keys not reachable: our fault, and logging in again would not help.
      if (!(error instanceof errors.JOSEError) || ['ERR_JOSE_GENERIC', 'ERR_JWKS_TIMEOUT'].includes(error.code)) throw error
      return null
    }
  }
  // Testing on this computer: the name comes from .dev.vars, which never goes online, and only localhost is let in.
  if (env.LOCAL_ADMIN && onThisComputer) return { email: env.LOCAL_ADMIN, local: true }
  return null
}

export const onlyAdmin = createMiddleware<{ Bindings: Env; Variables: { me: Me } }>(async (c, next) => {
  c.header('Cache-Control', 'no-store')
  const me = await whoIs(c.env, c.req.raw)
  if (!me) return c.json({ error: 'not allowed' }, 401)
  // Reading is safe, because no other website can see the answer. Changes must come from our own pages.
  if (c.req.method !== 'GET' && fromOurSite(c.req.raw.headers) !== true) return c.json({ error: 'not allowed' }, 403)
  c.set('me', me)
  return next()
})
