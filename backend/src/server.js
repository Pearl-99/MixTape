import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { atlasConnection } from './atlas.js'
dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
  quiet: true,
})
const { default: mongoose } = await import('mongoose')
const { createApp } = await import('./app.js')
const { Mixtape } = await import('./model.js')
let connecting = false
try {
  const { uri, ...options } = atlasConnection(process.env.MONGODB_URI)
  connecting = true
  await mongoose.connect(uri, { ...options, serverSelectionTimeoutMS: 10000 })
  await Mixtape.init()
  const port = Number(process.env.PORT || 4000)
  const server = createApp().listen(port, () =>
    console.log('Mixtape listening on port ' + port),
  )
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () =>
      server.close(async () => {
        await mongoose.disconnect()
        process.exit(0)
      }),
    )
} catch (error) {
  console.error(
    connecting
      ? 'Mixtape could not start. Check the Atlas database user, IP access list and server settings.'
      : error.message,
  )
  process.exitCode = 1
  await mongoose.disconnect()
}
