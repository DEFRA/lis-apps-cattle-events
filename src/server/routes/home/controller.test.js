import { TextEncoder } from 'node:util'

import { SignJWT } from 'jose'
import { createServer } from '#/server/server.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { config } from '#/config/config.js'

const encoder = new TextEncoder()

async function createHubJwt(permissions = ['lis-perm-cattle-read']) {
  return new SignJWT({
    email: 'test.user@example.com',
    firstName: 'Test',
    lastName: 'User',
    roles: [],
    permissions,
    serviceId: 'test-service'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('test-user')
    .setIssuer(config.get('auth.hubOrigins')[0])
    .setAudience(config.get('auth.hubJwt.audience'))
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(encoder.encode(config.get('auth.hubJwt.secret')))
}

describe('#homeController', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('Should provide expected response', async () => {
    const jwt = await createHubJwt()
    const { result, statusCode } = await server.inject({
      method: 'GET',
      url: '/',
      headers: {
        cookie: `${config.get('auth.hubJwt.cookieName')}=${jwt}`
      }
    })

    expect(result).toEqual(expect.stringContaining('Home |'))
    expect(statusCode).toBe(statusCodes.ok)
  })

  test('Should redirect to the hub when the JWT is missing', async () => {
    const { headers, statusCode } = await server.inject({
      method: 'GET',
      url: '/'
    })

    expect(statusCode).toBe(302)
    expect(headers.location).toContain(
      `${config.get('auth.hubOrigins')[0]}/auth/login?returnUrl=`
    )
  })
})
