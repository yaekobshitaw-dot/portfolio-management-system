export const logoutFailureMessage =
  'Server logout could not be confirmed. This session may remain usable until its one-hour expiry.'

export const completeAdminLogout = async ({
  token,
  revoke = true,
  clearToken,
  setAuth,
  request,
}) => {
  clearToken()
  setAuth({ token: null, admin: null, status: 'unauthenticated' })

  if (!token || !revoke) {
    return true
  }

  try {
    await request('/api/auth/logout', { method: 'POST', token })
    return true
  } catch {
    return false
  }
}

export const logoutAndRedirect = (logout, navigate) => {
  const logoutRequest = logout()
  navigate('/admin/login', { replace: true })

  return logoutRequest.then((serverLogoutSucceeded) => {
    if (!serverLogoutSucceeded) {
      navigate('/admin/login', {
        replace: true,
        state: { message: logoutFailureMessage },
      })
    }
    return serverLogoutSucceeded
  })
}
