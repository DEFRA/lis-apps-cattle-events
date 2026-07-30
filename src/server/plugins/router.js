import { existsSync } from 'node:fs'
import path from 'node:path'

import inert from '@hapi/inert'
import {
  createAuthGuard,
  createModuleAccessGuard,
  getHubJwtCookieOptions
} from '@livestock/hubs-infra-access/auth'

import { home } from '../routes/home/index.js'
import { about } from '../routes/about/index.js'
import { health } from '../routes/health/index.js'
import { serveStaticFiles } from './serve-static-files.js'
import { config } from '#/config/config.js'
import { moduleAccess } from '../../../module-access.js'

const authGuard = createAuthGuard({
  hubOrigin: config.get('auth.hubOrigin'),
  cookieName: config.get('auth.hubJwt.cookieName'),
  cookieOptions: getHubJwtCookieOptions({
    ttlSeconds: config.get('auth.hubJwt.ttlSeconds'),
    isSecure: config.get('session.cookie.secure')
  }),
  assetPath: config.get('assetPath'),
  port: config.get('port'),
  basePath: config.get('basePath'),
  secret: config.get('auth.hubJwt.secret'),
  issuer: config.get('auth.hubJwt.issuer'),
  audience: config.get('auth.hubJwt.audience')
})

const moduleAccessGuard = createModuleAccessGuard({
  assetPath: config.get('assetPath'),
  moduleAccess
})

// The frontend is pre-built in Docker images regardless of NODE_ENV, so serve
// the built assets whenever they exist rather than always falling back to
// Vite's dev middleware, which doesn't know how to serve them.
const hasBuiltAssets = existsSync(
  path.join(config.get('root'), '.public/.vite/manifest.json')
)

export const router = {
  plugin: {
    name: 'router',
    async register(server) {
      await server.register([inert])

      // Health-check route. Used by platform to check if service is running, do not remove!
      await server.register([health])

      // Application specific routes, add your own routes here
      await server.register([authGuard, moduleAccessGuard, home, about])

      // Static assets
      if (config.get('isProduction') || config.get('isTest') || hasBuiltAssets) {
        server.register(serveStaticFiles)
      } else {
        await (async () => {
          const createViteServer = (await import('vite')).createServer
          const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom'
          })

          await server.register({
            plugin: (await import('@defra/hapi-connect')).default,
            options: {
              path: '/public',
              middleware: [vite.middlewares]
            }
          })
        })()
      }
    }
  }
}
