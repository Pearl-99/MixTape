import { ConnectionString } from 'mongodb-connection-string-url'

// Atlas seed lists contain DNS names with optional ports. SRV's single-host
// and no-port restrictions are enforced by the MongoDB URI parser itself.
const atlasHost =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+mongodb\.net(?::([0-9]{1,5}))?$/i
const unsafeTLS = new Set([
  'tlsinsecure',
  'tlsallowinvalidcertificates',
  'tlsallowinvalidhostnames',
])

export function atlasConnection(uri, variable = 'MONGODB_URI') {
  let url
  try {
    url = new ConnectionString(uri)
  } catch {
    // Parser errors may contain the credentials and must not reach startup logs.
    throw new Error(
      'Set ' +
        variable +
        ' to a valid mongodb+srv:// or mongodb:// URI from Atlas → Connect → Drivers.',
    )
  }
  if (uri.includes('#'))
    throw new Error(
      variable +
        ' cannot contain a URI fragment. Percent-encode special characters in credentials.',
    )
  for (const host of url.hosts) {
    const match = atlasHost.exec(host)
    if (
      !match ||
      (match[1] && (Number(match[1]) < 1 || Number(match[1]) > 65535))
    ) {
      throw new Error(
        variable +
          ' must contain only Atlas hosts under mongodb.net with valid ports.',
      )
    }
  }
  for (const [key, value] of url.searchParams) {
    const name = key.toLowerCase()
    if (
      ((name === 'tls' || name === 'ssl' || name === 'rejectunauthorized') &&
        value !== 'true') ||
      (unsafeTLS.has(name) && value !== 'false') ||
      name === 'checkserveridentity' ||
      name === 'servername'
    ) {
      throw new Error(
        variable +
          ' requires TLS with certificate and hostname verification enabled.',
      )
    }
  }
  let dbName
  try {
    // Validate the supplied name before URL path normalization can turn
    // an invalid name such as "/a/../b" into a different database.
    const authorityAndPath = uri.slice(uri.indexOf('://') + 3).split('?', 1)[0]
    const start = authorityAndPath.indexOf('/')
    dbName =
      start < 0
        ? 'mixtape'
        : decodeURIComponent(authorityAndPath.slice(start + 1)) || 'mixtape'
  } catch {
    throw new Error(
      variable + ' contains an invalid percent-encoded database name.',
    )
  }
  if (/[\/\\."$ \u0000]/u.test(dbName) || Buffer.byteLength(dbName) >= 64) {
    throw new Error(variable + ' contains an invalid MongoDB database name.')
  }
  return { uri, dbName, tls: true }
}
