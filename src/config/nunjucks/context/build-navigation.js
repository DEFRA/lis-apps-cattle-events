/** @import { Request } from '@hapi/hapi' */

/**
 * @param {Request} [request]
 * @returns {{ text: string, href: string, current: boolean }[]}
 */
export function buildNavigation(request) {
  return [
    {
      text: 'Home',
      href: '/',
      current: request?.path === '/'
    },
    {
      text: 'About',
      href: '/about',
      current: request?.path === '/about'
    }
  ]
}
