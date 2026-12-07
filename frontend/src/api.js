export async function api(path, options = {}) {
  let response
  try {
    response = await fetch('/api' + path, {
      ...options,
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new Error(
      'We couldn’t reach Mixtape. Check your connection and try again.',
    )
  }
  const body = await response
    .json()
    .catch(() => ({
      message: 'Mixtape is temporarily unavailable. Please try again.',
    }))
  if (!response.ok) {
    const error = new Error(body.message || 'Please try again.')
    error.status = response.status
    throw error
  }
  return body.data
}
