import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync, readdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const address = Object.values(networkInterfaces()).flat().find(
  (item) => item.family === 'IPv4' && item.address.startsWith('192.168.') && !item.internal,
)
if (!address) throw new Error('Connect the computer to your home network first.')
const ip = address.address
const port = 4173
const url = ip + ':' + port
const subnet = ip.slice(0, ip.lastIndexOf('.') + 1)
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8',
}
const assets = new Map()
for (const folder of ['', 'assets/']) {
  for (const file of readdirSync(join(root, folder), { withFileTypes: true })) {
    if (!folder && !['index.html', 'sprout.svg', 'sprout.webp', 'third-party-licenses.md'].includes(file.name)) continue
    const type = mime[extname(file.name)]
    if (file.isFile() && type) {
      assets.set('/' + folder + file.name, { type, data: readFileSync(join(root, folder, file.name)) })
    }
  }
}
if (!assets.has('/index.html')) throw new Error('Run npm run build before starting the preview.')
assets.set('/', assets.get('/index.html'))

const server = createServer((req, res) => {
  if (!req.socket.remoteAddress.startsWith(subnet) || req.headers.host !== url) return res.writeHead(403).end()
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  const asset = assets.get(req.url.split('?')[0])
  if (!asset) return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': asset.type,
    'Content-Length': asset.data.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(req.method === 'GET' ? asset.data : undefined)
})
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? 'Port 4173 is already in use on ' + ip : error.message)
  process.exitCode = 1
})
server.listen(port, ip, () => {
  console.log('MoneyWise is available on your home network at http://' + url + '/')
  console.log('This preview stops after 60 minutes. Press Ctrl+C to stop it sooner.')
  setTimeout(() => server.close(), 60 * 60 * 1000).unref()
})
