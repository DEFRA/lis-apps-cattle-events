import hapiPulse from 'hapi-pulse'

import { createLogger } from '../common/helpers/logging/logger.js'

const PULSE_TIMEOUT_SECONDS = 10
const MILLISECONDS_PER_SECOND = 1000
const tenSeconds = PULSE_TIMEOUT_SECONDS * MILLISECONDS_PER_SECOND

const pulse = {
  plugin: hapiPulse,
  options: {
    logger: createLogger(),
    timeout: tenSeconds
  }
}

export { pulse }
