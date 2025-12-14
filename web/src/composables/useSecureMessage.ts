/**
 * Secure messaging using the Go WASM SDK.
 * Uses secubird.encryptMessage and secubird.decryptMessage from the Go code.
 * The Go code now embeds the IV in the ciphertext for cross-device support.
 */

// Window.secubird type is declared in useSecuBird.ts

let currentSessionId: string | null = null

/**
 * Initialize secure messaging - login to Go SDK with session credentials
 */
export function initSecureMessaging(sessionId: string): boolean {
  if (!window.secubird) {
    console.error('[SecureMessage] Go SDK not available')
    return false
  }

  // If already in this session, skip
  if (currentSessionId === sessionId) {
    console.log('[SecureMessage] Already initialized for session:', sessionId.substring(0, 8))
    return true
  }

  // Logout from previous session if any
  if (currentSessionId) {
    try {
      window.secubird.logout()
    } catch (e) {
      // Ignore logout errors
    }
  }

  // Login with session-based credentials
  // Both client and agent use the same credentials to get the same encryption key
  const email = `session-${sessionId}@secubird.local`
  const password = sessionId

  try {
    window.secubird.loginOrRegister(email, password)
    currentSessionId = sessionId
    console.log('[SecureMessage] Initialized for session:', sessionId.substring(0, 8))
    return true
  } catch (err) {
    console.error('[SecureMessage] Init failed:', err)
    return false
  }
}

/**
 * Clear secure messaging context
 */
export function clearSecureMessaging(): void {
  if (window.secubird && currentSessionId) {
    try {
      window.secubird.logout()
    } catch (e) {
      // Ignore
    }
  }
  currentSessionId = null
  console.log('[SecureMessage] Context cleared')
}

/**
 * Encrypt a message using Go SDK
 */
export async function encryptMessage(message: string): Promise<string | null> {
  if (!window.secubird) {
    console.error('[SecureMessage] Go SDK not available')
    return null
  }

  if (!currentSessionId) {
    console.error('[SecureMessage] Not initialized - call initSecureMessaging first')
    return null
  }

  try {
    const encrypted = window.secubird.encryptMessage(message)
    if (encrypted && typeof encrypted === 'string') {
      console.log('[SecureMessage] Encrypted:', message.substring(0, Math.min(15, message.length)) + '...')
      return encrypted
    }
    console.error('[SecureMessage] Encryption returned invalid result')
    return null
  } catch (err) {
    console.error('[SecureMessage] Encryption failed:', err)
    return null
  }
}

/**
 * Decrypt a message using Go SDK
 */
export async function decryptMessage(ciphertext: string): Promise<string | null> {
  if (!window.secubird) {
    console.error('[SecureMessage] Go SDK not available')
    return null
  }

  if (!currentSessionId) {
    console.error('[SecureMessage] Not initialized')
    return null
  }

  try {
    const decrypted = window.secubird.decryptMessage(ciphertext)
    // Check if decryption returned a valid string
    if (decrypted && typeof decrypted === 'string') {
      console.log('[SecureMessage] Decrypted:', decrypted.substring(0, 15) + '...')
      return decrypted
    }
    console.error('[SecureMessage] Decryption returned invalid result')
    return null
  } catch (err) {
    console.error('[SecureMessage] Decryption failed:', err)
    return null
  }
}

export function isSecureMessagingReady(): boolean {
  return currentSessionId !== null && window.secubird !== undefined
}

export function getCurrentSessionId(): string | null {
  return currentSessionId
}

