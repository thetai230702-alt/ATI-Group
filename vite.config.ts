import { createReadStream, statSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Vite's static-file middleware does not consistently advertise/serve byte
 * ranges for large SQLite files. sql.js-httpvfs relies on real HTTP 206
 * responses, so serve the dictionary files with explicit Range support.
 */
function sqliteRangeServer(): Plugin {
  const publicDir = resolve(process.cwd(), 'public')
  const handle = (
    req: IncomingMessage & { url?: string },
    res: ServerResponse,
    next: () => void,
  ) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()

    let pathname = ''
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname
    } catch {
      return next()
    }

    const match = pathname.match(/(?:^|\/)data\/(dictionary_en_vi\.(?:db|bin))$/)
    if (!match) return next()

    const filePath = resolve(publicDir, 'data', basename(match[1]))
    let size: number
    try {
      size = statSync(filePath).size
    } catch {
      res.statusCode = 404
      res.end('Dictionary database not found')
      return
    }

    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Content-Type', 'application/vnd.sqlite3')
    res.setHeader('Cache-Control', 'no-cache, no-transform')

    const rangeHeader = req.headers.range
    if (!rangeHeader) {
      res.statusCode = 200
      res.setHeader('Content-Length', size)
      if (req.method === 'HEAD') return res.end()
      createReadStream(filePath).pipe(res)
      return
    }

    const range = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader)
    if (!range || (!range[1] && !range[2])) {
      res.statusCode = 416
      res.setHeader('Content-Range', `bytes */${size}`)
      return res.end()
    }

    let start: number
    let end: number
    if (!range[1]) {
      const suffixLength = Number(range[2])
      if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
        res.statusCode = 416
        res.setHeader('Content-Range', `bytes */${size}`)
        return res.end()
      }
      start = Math.max(size - suffixLength, 0)
      end = size - 1
    } else {
      start = Number(range[1])
      end = range[2] ? Number(range[2]) : size - 1
    }

    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
      res.statusCode = 416
      res.setHeader('Content-Range', `bytes */${size}`)
      return res.end()
    }

    end = Math.min(end, size - 1)
    res.statusCode = 206
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    res.setHeader('Content-Length', end - start + 1)
    if (req.method === 'HEAD') return res.end()
    createReadStream(filePath, { start, end }).pipe(res)
  }

  return {
    name: 'ati-sqlite-http-range',
    configureServer(server) {
      server.middlewares.use(handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle)
    },
  }
}

export default defineConfig({
  plugins: [sqliteRangeServer(), react()],
})
