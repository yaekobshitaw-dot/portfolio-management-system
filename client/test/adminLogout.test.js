import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  completeAdminLogout,
  logoutAndRedirect,
  logoutFailureMessage,
} from '../src/lib/adminLogout.js'

test('local session clears even when server logout fails', async () => {
  const calls = []
  const result = await completeAdminLogout({
    token: 'test-token',
    clearToken: () => calls.push('clear-token'),
    setAuth: (auth) => calls.push(auth),
    request: async (path, options) => {
      calls.push({ path, options })
      throw new Error('network unavailable')
    },
  })

  assert.equal(result, false)
  assert.equal(calls[0], 'clear-token')
  assert.deepEqual(calls[1], {
    token: null,
    admin: null,
    status: 'unauthenticated',
  })
  assert.equal(calls[2].path, '/api/auth/logout')
  assert.equal(calls[2].options.method, 'POST')
  assert.equal(calls[2].options.token, 'test-token')
})

test('redirect happens immediately and reports a failed revocation', async () => {
  let resolveLogout
  const logoutRequest = new Promise((resolve) => {
    resolveLogout = resolve
  })
  const navigations = []
  const operation = logoutAndRedirect(() => logoutRequest, (...args) => navigations.push(args))

  assert.deepEqual(navigations, [['/admin/login', { replace: true }]])
  resolveLogout(false)

  assert.equal(await operation, false)
  assert.deepEqual(navigations[1], [
    '/admin/login',
    { replace: true, state: { message: logoutFailureMessage } },
  ])
})

test('password-change logout clears local state without a second revocation request', async () => {
  let requested = false
  const result = await completeAdminLogout({
    token: 'invalidated-token',
    revoke: false,
    clearToken() {},
    setAuth() {},
    request: async () => {
      requested = true
    },
  })

  assert.equal(result, true)
  assert.equal(requested, false)
})
