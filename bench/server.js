import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'

const files = new Set([
  'index.html',
  'public/models/study.glb',
  'node_modules/three/examples/jsm/loaders/GLTFLoader.js',
  'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
  'viewer.js',
  'camera.js',
  'mechanics.js',
  'parts.js',
  'style.css',
  'node_modules/three/build/three.module.js',
  'node_modules/three/build/three.core.js',
])
const mime = {
  glb: 'model/gltf-binary',
  js: 'text/javascript',
  html: 'text/html',
  css: 'text/css',
}
export async function serve() {
  const server = createServer(async (req, res) => {
    const path = req.url === '/' ? 'index.html' : req.url.slice(1)
    if (!files.has(path)) return res.writeHead(404).end()
    try {
      const data = await readFile(new URL(path, import.meta.url))
      res
        .writeHead(200, { 'content-type': mime[path.split('.').pop()] })
        .end(data)
    } catch {
      res.writeHead(500).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server
}
if (process.argv[1] === import.meta.filename) {
  const server = await serve()
  console.log('http://127.0.0.1:' + server.address().port)
}
