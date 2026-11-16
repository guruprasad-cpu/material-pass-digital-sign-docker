
/**
 * JSONsigner browser bridge (Vue-compatible ES module).
 *
 * The PIN is entered only in the local signer popup.
 * It is never sent to the Material Pass server.
 */

const DEFAULT_SIGNER_URL = 'http://127.0.0.1:5050'
const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000

const EVENTS = {
  ready: 'jsonsigner:ready',
  request: 'jsonsigner:request',
  result: 'jsonsigner:result',
  cancel: 'jsonsigner:cancel'
}

export function signJson(payload, options = {}) {
  const signerUrl = String(
    options.signerUrl || DEFAULT_SIGNER_URL
  ).replace(/\/+$/, '')

  const timeoutMs = Number(
    options.timeoutMs || DEFAULT_TIMEOUT_MS
  )

  if (payload === undefined) {
    return Promise.reject(
      new Error('signJson: a JSON payload is required.')
    )
  }

  // Convert Vue reactive objects into plain JSON objects.
  let safePayload

  try {
    const json = JSON.stringify(payload)

    if (json === undefined) {
      throw new Error('Payload did not produce JSON.')
    }

    safePayload = JSON.parse(json)
  } catch (error) {
    const invalid = new Error(
      'The signing payload must contain only JSON-compatible values: ' +
      error.message
    )

    invalid.code = 'invalid_payload'
    return Promise.reject(invalid)
  }

  let signerOrigin

  try {
    signerOrigin = new URL(signerUrl).origin
  } catch {
    return Promise.reject(
      new Error(`Invalid signer URL: ${signerUrl}`)
    )
  }

  return new Promise((resolve, reject) => {

    // Must execute directly from the user's click event.
    const popup = window.open(
      signerUrl + '/sign',
      'jsonsigner_' + Math.random().toString(36).slice(2),
      'popup=yes,width=560,height=780,resizable=yes,scrollbars=yes'
    )

    if (!popup) {
      reject(
        new Error(
          'Signing window blocked. Please allow popups.'
        )
      )
      return
    }

    let settled = false
    let ready = false
    let watchTimer
    let timeoutTimer

    const cleanup = () => {
      clearInterval(watchTimer)
      clearTimeout(timeoutTimer)

      window.removeEventListener(
        'message',
        onMessage
      )
    }

    const settle = (fn, value) => {
      if (settled) return

      settled = true
      cleanup()

      try {
        if (!popup.closed) popup.close()
      } catch {
        // Popup already closed.
      }

      fn(value)
    }

    const fail = (message, code) => {
      const error = new Error(message)
      error.code = code
      settle(reject, error)
    }

    function onMessage(event) {

      if (event.origin !== signerOrigin) return
      if (event.source !== popup) return

      const message = event.data

      if (!message || typeof message !== 'object') {
        return
      }

      if (message.type === EVENTS.ready) {

        ready = true

        try {
          popup.postMessage(
            {
              type: EVENTS.request,
              payload: safePayload
            },
            signerOrigin
          )
        } catch (error) {
          fail(
            'Unable to send signing payload: ' +
            error.message,
            'invalid_payload'
          )
        }

      } else if (message.type === EVENTS.result) {

        if (
          !message.envelope ||
          typeof message.envelope.s !== 'string'
        ) {
          fail(
            'Invalid signing result received.',
            'invalid_result'
          )
          return
        }

        settle(resolve, {
          envelope: message.envelope,
          keyId: message.key_id
        })

      } else if (message.type === EVENTS.cancel) {

        fail(
          'Signing was cancelled.',
          'cancelled'
        )
      }
    }

    window.addEventListener(
      'message',
      onMessage
    )

    watchTimer = setInterval(() => {

      if (popup.closed && !settled) {

        fail(
          ready
            ? 'Signing window closed before returning a result.'
            : 'Signing window could not load. Check whether jsonsigner is running at ' + signerUrl,
          'popup_closed'
        )
      }

    }, 500)

    timeoutTimer = setTimeout(() => {
      fail(
        'Signing timed out.',
        'timeout'
      )
    }, timeoutMs)

  })
}

export default signJson
