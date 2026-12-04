// Browser-side encryption (Web Crypto API, no third-party crypto).
//  - Survivor / branch answers are encrypted HERE before they are sent.
//  - The caseworker's private key arrives wrapped with a passphrase and is unwrapped HERE.
// The server never sees readable case answers or the private key.
const enc = new TextEncoder()
const dec = new TextDecoder()
const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' }

// Always fetch the current public key (never cached), so a key rotation or demo reset
// can never leave a page encrypting with an old key.
export async function orgPublicKey(path = '/api/public/org-key') {
  const r = await fetch(path, { credentials: 'same-origin', cache: 'no-store' })
  return (await r.json()).publicJwk
}

export async function encryptForOrg(payload, publicJwk) {
  const pub = await crypto.subtle.importKey('jwk', publicJwk, RSA, false, ['encrypt'])
  const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, enc.encode(JSON.stringify(payload)))
  const raw = await crypto.subtle.exportKey('raw', aesKey)
  const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw)
  return { alg: 'RSA-OAEP-2048+AES-GCM-256', iv: toB64(iv), ct: toB64(ct), key: toB64(wrapped) }
}

export async function decryptBox(box, privateJwk) {
  const priv = await crypto.subtle.importKey('jwk', privateJwk, RSA, false, ['decrypt'])
  const rawKey = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, priv, fromB64(box.key))
  const aesKey = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt'])
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, aesKey, fromB64(box.ct))
  return JSON.parse(dec.decode(pt))
}

export async function unwrapPrivateKey(wrapped, passphrase) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const kek = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(wrapped.salt), iterations: wrapped.iterations, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  )
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(wrapped.iv) }, kek, fromB64(wrapped.ct))
  return JSON.parse(dec.decode(pt))
}

// The unlocked key lives only in this browser tab's memory/session, never on the server.
const KEY = 'mewcha:cw-key'
export const saveSessionKey = (jwk) => sessionStorage.setItem(KEY, JSON.stringify(jwk))
export const loadSessionKey = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } }
export const clearSessionKey = () => sessionStorage.removeItem(KEY)
