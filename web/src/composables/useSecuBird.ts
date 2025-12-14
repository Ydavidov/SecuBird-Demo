import { ref } from 'vue'

// Extend Window interface for Go and secubird
declare global {
  interface Window {
    Go: new () => {
      run: (instance: WebAssembly.Instance) => Promise<void>
      importObject: WebAssembly.Imports
    }
    secubird: {
      loginOrRegister: (email: string, password: string) => void
      logout: () => void
      encryptMessage: (message: string) => string
      decryptMessage: (ciphertext: string) => string
    }
  }
}

const isReady = ref(false)
const isLoggedIn = ref(false)
const currentUser = ref<string | null>(null)
const isLoading = ref(false)
const error = ref<string | null>(null)

let goInstance: InstanceType<typeof window.Go> | null = null

export function useSecuBird() {
  
  async function init(): Promise<boolean> {
    if (isReady.value) return true
    
    isLoading.value = true
    error.value = null
    
    try {
      // Load wasm_exec.js if not already loaded
      if (!window.Go) {
        await loadScript('/wasm/wasm_exec.js')
      }
      
      // Initialize Go
      goInstance = new window.Go()
      
      // Load and instantiate the WASM module
      const result = await WebAssembly.instantiateStreaming(
        fetch('/wasm/main.wasm'),
        goInstance.importObject
      )
      
      // Run the Go program (don't await - it runs indefinitely)
      goInstance.run(result.instance)
      
      // Wait a bit for the SDK to initialize
      await new Promise(resolve => setTimeout(resolve, 100))
      
      if (window.secubird) {
        isReady.value = true
        console.log('[SecuBird] SDK initialized successfully')
        return true
      } else {
        throw new Error('SecuBird SDK not found on window')
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to initialize SDK'
      console.error('[SecuBird] Initialization failed:', err)
      return false
    } finally {
      isLoading.value = false
    }
  }
  
  function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = src
      script.onload = () => resolve()
      script.onerror = () => reject(new Error(`Failed to load script: ${src}`))
      document.head.appendChild(script)
    })
  }
  
  function loginOrRegister(email: string, password: string): boolean {
    if (!isReady.value || !window.secubird) {
      error.value = 'SDK not initialized'
      return false
    }
    
    try {
      window.secubird.loginOrRegister(email, password)
      isLoggedIn.value = true
      currentUser.value = email
      console.log('[SecuBird] Logged in as:', email)
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Login failed'
      console.error('[SecuBird] Login failed:', err)
      return false
    }
  }
  
  function logout(): boolean {
    if (!isReady.value || !window.secubird) {
      return false
    }
    
    try {
      window.secubird.logout()
      isLoggedIn.value = false
      currentUser.value = null
      console.log('[SecuBird] Logged out')
      return true
    } catch (err) {
      console.error('[SecuBird] Logout failed:', err)
      return false
    }
  }
  
  function encryptMessage(message: string): string | null {
    if (!isReady.value || !isLoggedIn.value || !window.secubird) {
      error.value = 'Must be logged in to encrypt'
      return null
    }
    
    try {
      const encrypted = window.secubird.encryptMessage(message)
      console.log('[SecuBird] Message encrypted')
      return encrypted
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Encryption failed'
      console.error('[SecuBird] Encryption failed:', err)
      return null
    }
  }
  
  function decryptMessage(ciphertext: string): string | null {
    if (!isReady.value || !isLoggedIn.value || !window.secubird) {
      error.value = 'Must be logged in to decrypt'
      return null
    }
    
    try {
      const decrypted = window.secubird.decryptMessage(ciphertext)
      console.log('[SecuBird] Message decrypted')
      return decrypted
    } catch (err) {
      console.error('[SecuBird] Decryption failed:', err)
      return null
    }
  }
  
  return {
    // State
    isReady,
    isLoggedIn,
    isLoading,
    currentUser,
    error,
    // Methods
    init,
    loginOrRegister,
    logout,
    encryptMessage,
    decryptMessage
  }
}

