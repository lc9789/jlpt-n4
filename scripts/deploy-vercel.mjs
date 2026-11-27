import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import https from 'node:https'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const distDir = path.join(root, 'dist')
const token = process.env.VERCEL_TOKEN
const apiIp = process.env.VERCEL_API_IP || '76.76.21.9'
const projectName = process.env.VERCEL_PROJECT_NAME || 'jlpt-n4'

if (!token) {
  console.error('Missing VERCEL_TOKEN')
  process.exit(1)
}

const agent = new https.Agent({
  lookup(hostname, options, callback) {
    if (typeof options === 'function') {
      callback = options
      options = {}
    }
    if (hostname === 'api.vercel.com') {
      if (options && options.all) {
        callback(null, [{ address: apiIp, family: 4 }])
      } else {
        callback(null, apiIp, 4)
      }
      return
    }
    import('node:dns').then(({ lookup }) => lookup(hostname, options, callback))
  },
})

function request(method, urlPath, body) {
  const payload = body ? JSON.stringify(body) : null
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        protocol: 'https:',
        hostname: 'api.vercel.com',
        path: urlPath,
        method,
        agent,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8')
          let json = null
          try {
            json = JSON.parse(text)
          } catch {
            json = { raw: text }
          }
          if (res.statusCode && res.statusCode >= 400) {
            reject(new Error(`${method} ${urlPath} -> ${res.statusCode}: ${text}`))
            return
          }
          resolve(json)
        })
      },
    )
    req.on('error', reject)
    if (payload) req.write(payload)
    req.end()
  })
}

async function walk(dir, base = '') {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const rel = path.posix.join(base, entry.name)
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(abs, rel)))
    } else {
      files.push({ abs, rel })
    }
  }
  return files
}

async function main() {
  const listed = await walk(distDir)
  console.log(`Uploading ${listed.length} files from dist/`)

  const files = []
  for (const f of listed) {
    const buf = await readFile(f.abs)
    const info = await stat(f.abs)
    files.push({
      file: f.rel,
      data: buf.toString('base64'),
      encoding: 'base64',
      size: info.size,
    })
  }

  const deployment = await request('POST', '/v13/deployments?forceNew=1&skipAutoDetectionConfirmation=1', {
    name: projectName,
    files: files.map(({ file, data, encoding }) => ({ file, data, encoding })),
    projectSettings: {
      framework: null,
      buildCommand: null,
      outputDirectory: null,
    },
    target: 'production',
  })

  console.log('Deployment created:')
  console.log(`  id: ${deployment.id}`)
  console.log(`  url: https://${deployment.url}`)
  if (deployment.aliasAssigned) {
    console.log(`  alias assigned`)
  }
  const aliases = deployment.alias || deployment.aliases || []
  if (aliases.length) {
    for (const a of aliases) console.log(`  alias: https://${a}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
