import { serve } from '@hono/node-server'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, FRONTEND_URL } from './auth.js'
import { boards } from './boards.js'
import { live } from './live.js'
import { requireLogin } from './middleware.js'

const PORT = 3001

const app = new Hono()
// A WebSocket starts as a normal request and is then taken over by the server (see injectWebSocket below).
const { upgradeWebSocket, injectWebSocket } = createNodeWebSocket({ app })

// The frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// One place, before all board routes: without a login, nothing gets through.
app.use('/boards/*', requireLogin)
// The live connection lies under /boards/:id/, so its handshake passes the same login and membership checks.
boards.get('/:id/live', upgradeWebSocket(live))
app.route('/boards', boards)

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
injectWebSocket(server)
