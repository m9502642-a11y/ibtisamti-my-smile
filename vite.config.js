import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import login from './api/login.js'
import logout from './api/logout.js'
import session from './api/session.js'
import data from './api/data.js'
import users from './api/users.js'
import accountPin from './api/account-pin.js'

const apiHandlers = {
  '/api/login': login,
  '/api/logout': logout,
  '/api/session': session,
  '/api/data': data,
  '/api/users': users,
  '/api/account-pin': accountPin,
}

function localApiPlugin() {
  return {
    name: 'internal-api-local',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = new URL(request.url || '/', 'http://localhost').pathname
        const handler = apiHandlers[path]
        if (!handler) return next()
        try {
          await handler(request, response)
        } catch (error) {
          console.error('Local API request failed', error)
          if (!response.headersSent) {
            response.statusCode = 500
            response.setHeader('Content-Type', 'application/json; charset=utf-8')
            response.end(JSON.stringify({ error: 'تعذر تنفيذ طلب الخادم المحلي.' }))
          }
        }
      })
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_SESSION_SECRET']) {
    if (env[key] && !process.env[key]) process.env[key] = env[key]
  }

  return {
    plugins: [react(), localApiPlugin()],
    server: {
      port: 5500,
      host: '0.0.0.0'
    }
  }
})