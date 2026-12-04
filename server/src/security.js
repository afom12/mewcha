// Server-side crypto helpers (Node's built-in Web Crypto, same algorithms as the browser).
import crypto from 'node:crypto'

const { subtle } = crypto.webcrypto
const enc = new TextEncoder()
const b64 = (buf) => Buffer.from(buf).toString('base64')
const unb64 = (s) => new Uint8Array(Buffer.from(s, 'base64'))

export const randomId = (prefix = '') => prefix + crypto.randomBytes(5).toString('base64url').toUpperCase().replace(/[^A-Z0-9]/g, 'X')
export const randomToken = () => crypto.randomBytes(32).toString('base64url')
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')
export const sixDigitCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')

const RSA = { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }

// The organisation's case-file key pair. The private key is stored ONLY wrapped with a
// passphrase (PBKDF2 -> AES-GCM). The server can never read case files itself.
export async function createOrgKey(passphrase) {
  const pair = await subtle.generateKey(RSA, true, ['encrypt', 'decrypt'])
  const publicJwk = await subtle.exportKey('jwk', pair.publicKey)
  const privateJwk = await subtle.exportKey('jwk', pair.privateKey)
  const salt = crypto.randomBytes(16)
  const iv = crypto.randomBytes(12)
  const base = await subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const kek = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210_000, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt'])
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, kek, enc.encode(JSON.stringify(privateJwk)))
  return { publicJwk, wrapped: { kdf: 'PBKDF2-SHA256', iterations: 210_000, salt: b64(salt), iv: b64(iv), ct: b64(ct) } }
}

// Used only for channels where the server unavoidably receives the text (USSD, branch form):
// it encrypts immediately, so nothing readable is stored.
export async function encryptForOrg(payload, publicJwk) {
  const pub = await subtle.importKey('jwk', publicJwk, RSA, false, ['encrypt'])
  const aes = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = crypto.randomBytes(12)
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(JSON.stringify(payload)))
  const raw = await subtle.exportKey('raw', aes)
  const key = await subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw)
  return { alg: 'RSA-OAEP-2048+AES-GCM-256', iv: b64(iv), ct: b64(ct), key: b64(key) }
}

export function isEncryptedBox(x) {
  return x && typeof x === 'object' && ['iv', 'ct', 'key'].every((k) => typeof x[k] === 'string' && x[k].length < 20_000)
}

export { unb64 }
