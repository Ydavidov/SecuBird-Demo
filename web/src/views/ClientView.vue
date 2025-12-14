<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '../composables/useApi'
import { useSecuBird } from '../composables/useSecuBird'
import { initSecureMessaging, encryptMessage, decryptMessage, clearSecureMessaging } from '../composables/useSecureMessage'
import type { Session, Message } from '../types'
import ChatWindow from '../components/ChatWindow.vue'

const router = useRouter()
const api = useApi()
const secubird = useSecuBird()

// Form state
const clientName = ref('')
const subject = ref('')
const isCreating = ref(false)

// Session state
const session = ref<Session | null>(null)
const decryptedMessages = ref<Message[]>([])
const pollingInterval = ref<number | null>(null)

// SDK state
const sdkStatus = ref<'loading' | 'ready' | 'error'>('loading')

const isSessionActive = computed(() => 
  session.value && session.value.status !== 'closed'
)

// Initialize SDK on mount
onMounted(async () => {
  const savedName = localStorage.getItem('secubird_client_name')
  if (savedName) clientName.value = savedName
  
  sdkStatus.value = 'loading'
  const success = await secubird.init()
  sdkStatus.value = success ? 'ready' : 'error'
})

async function startSession() {
  if (!clientName.value.trim() || !subject.value.trim()) return
  if (sdkStatus.value !== 'ready') {
    alert('SDK not ready. Please wait or refresh the page.')
    return
  }
  
  isCreating.value = true
  try {
    // Create session first to get the session ID
    session.value = await api.createSession(clientName.value.trim(), subject.value.trim())
    
    // Initialize secure messaging (handles SDK login)
    initSecureMessaging(session.value.id)
    
    startPolling()
  } catch (err) {
    console.error('Failed to create session:', err)
    alert('Failed to create session. Make sure the backend is running.')
  } finally {
    isCreating.value = false
  }
}

async function sendMessage(content: string) {
  if (!session.value) return
  
  try {
    // Encrypt the message
    const encrypted = await encryptMessage(content)
    
    if (!encrypted) {
      console.error('Failed to encrypt message')
      return
    }
    
    await api.sendMessage(
      session.value.id,
      clientName.value,
      'client',
      encrypted
    )
    
    // Immediately fetch updated session
    await refreshSession()
  } catch (err) {
    console.error('Failed to send message:', err)
  }
}

async function refreshSession() {
  if (!session.value) return
  
  try {
    session.value = await api.getSession(session.value.id)
    
    // Decrypt messages
    const decoded: Message[] = []
    for (const msg of session.value.messages) {
      // System messages are not secured
      if (msg.senderType === 'system' || msg.sender === 'system') {
        decoded.push(msg)
        continue
      }
      
      // Decrypt the message
      const decodedContent = await decryptMessage(msg.content)
      decoded.push({
        ...msg,
        content: decodedContent || msg.content
      })
    }
    decryptedMessages.value = decoded
  } catch (err) {
    console.error('Failed to refresh session:', err)
  }
}

async function closeSession() {
  if (!session.value) return
  
  try {
    session.value = await api.closeSession(session.value.id)
    stopPolling()
    secubird.logout()
    clearSecureMessaging()
  } catch (err) {
    console.error('Failed to close session:', err)
  }
}

function startPolling() {
  refreshSession()
  pollingInterval.value = window.setInterval(refreshSession, 2000)
}

function stopPolling() {
  if (pollingInterval.value) {
    clearInterval(pollingInterval.value)
    pollingInterval.value = null
  }
}

function newSession() {
  session.value = null
  decryptedMessages.value = []
  subject.value = ''
  secubird.logout()
  clearSecureMessaging()
}

function saveName() {
  localStorage.setItem('secubird_client_name', clientName.value)
}

onUnmounted(() => {
  stopPolling()
})
</script>

<template>
  <div class="client-view">
    <header class="header">
      <button class="back-btn" @click="router.push('/')">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/>
          <polyline points="12 19 5 12 12 5"/>
        </svg>
        Back
      </button>
      
      <div class="header-center">
        <h1>Client Support</h1>
      </div>
      
      <div class="header-right">
        <span v-if="session" class="badge" :class="`badge-${session.status}`">
          <span class="badge-dot"></span>
          {{ session.status }}
        </span>
        <span v-else class="sdk-status" :class="sdkStatus">
          <span class="status-dot"></span>
          {{ sdkStatus === 'loading' ? 'Loading SDK...' : sdkStatus === 'ready' ? 'E2E Ready' : 'SDK Error' }}
        </span>
      </div>
    </header>
    
    <main class="main">
      <!-- SDK Loading/Error State -->
      <div v-if="sdkStatus === 'loading'" class="sdk-loading">
        <div class="spinner"></div>
        <p>Initializing SecuBird encryption...</p>
      </div>
      
      <!-- Session Form -->
      <div v-else-if="!session" class="form-container animate-fade-in">
        <div class="form-card card">
          <div class="form-header">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <h2>Start Secure Support Session</h2>
            <p class="text-secondary">Your messages will be end-to-end encrypted</p>
          </div>
          
          <div v-if="sdkStatus === 'error'" class="sdk-error">
            <p>⚠️ SDK failed to load. Messages will not be secured.</p>
          </div>
          
          <form @submit.prevent="startSession" class="form">
            <div class="form-group">
              <label for="name">Your Name</label>
              <input
                id="name"
                v-model="clientName"
                @blur="saveName"
                type="text"
                class="input"
                placeholder="Enter your name"
                required
              />
            </div>
            
            <div class="form-group">
              <label for="subject">Subject</label>
              <input
                id="subject"
                v-model="subject"
                type="text"
                class="input"
                placeholder="Brief description of your issue"
                required
              />
            </div>
            
            <button type="submit" class="btn btn-primary btn-full" :disabled="isCreating || sdkStatus === 'loading'">
              <span v-if="isCreating">Creating Secure Session...</span>
              <span v-else>🔒 Start Secure Session</span>
            </button>
          </form>
        </div>
      </div>
      
      <!-- Chat Session -->
      <div v-else class="chat-container animate-fade-in">
        <div class="session-info card">
          <div class="session-details">
            <div>
              <span class="text-muted text-sm">Subject</span>
              <p class="session-subject">{{ session.subject }}</p>
            </div>
            <div v-if="session.agentName">
              <span class="text-muted text-sm">Agent</span>
              <p class="text-accent">{{ session.agentName }}</p>
            </div>
            <div v-else>
              <span class="text-muted text-sm">Status</span>
              <p class="waiting-text">
                <span class="dot animate-pulse"></span>
                Waiting for an agent...
              </p>
            </div>
            <div class="encryption-badge">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              E2E Encrypted
            </div>
          </div>
          
          <div class="session-actions">
            <button 
              v-if="session.status === 'closed'" 
              @click="newSession" 
              class="btn btn-primary"
            >
              New Session
            </button>
            <button 
              v-else 
              @click="closeSession" 
              class="btn btn-secondary"
            >
              End Session
            </button>
          </div>
        </div>
        
        <div class="chat-area">
          <ChatWindow
            :messages="decryptedMessages"
            :current-user="clientName"
            user-type="client"
            :disabled="session.status === 'closed' || session.status === 'waiting'"
            :placeholder="session.status === 'waiting' ? 'Waiting for an agent to join...' : 'Type your message...'"
            @send="sendMessage"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.client-view {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  font-family: inherit;
  font-size: 0.9rem;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
}

.back-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-light);
}

.header-center h1 {
  font-size: 1.25rem;
  font-weight: 600;
}

.header-right {
  min-width: 120px;
  text-align: right;
}

.sdk-status {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  font-size: 0.75rem;
  border-radius: 9999px;
  background: var(--bg-tertiary);
}

.sdk-status.loading {
  color: var(--warning);
}

.sdk-status.ready {
  color: var(--success);
}

.sdk-status.error {
  color: var(--danger);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.sdk-status.loading .status-dot {
  animation: pulse 1s ease-in-out infinite;
}

.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
}

/* SDK Loading */
.sdk-loading {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  color: var(--text-secondary);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Form */
.form-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-card {
  width: 100%;
  max-width: 440px;
}

.form-header {
  text-align: center;
  margin-bottom: 2rem;
}

.form-header svg {
  color: var(--accent);
  margin-bottom: 1rem;
}

.form-header h2 {
  margin-bottom: 0.5rem;
}

.sdk-error {
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: var(--radius);
  color: var(--danger);
  font-size: 0.875rem;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.btn-full {
  width: 100%;
  margin-top: 0.5rem;
}

/* Chat */
.chat-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 900px;
  width: 100%;
  margin: 0 auto;
}

.session-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}

.session-details {
  display: flex;
  gap: 2rem;
  align-items: center;
}

.session-subject {
  font-weight: 500;
}

.waiting-text {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--warning);
}

.dot {
  width: 8px;
  height: 8px;
  background: var(--warning);
  border-radius: 50%;
}

.encryption-badge {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  font-size: 0.75rem;
  color: var(--accent);
  background: rgba(16, 185, 129, 0.1);
  border-radius: 9999px;
}

.chat-area {
  flex: 1;
  min-height: 400px;
  display: flex;
  flex-direction: column;
}

@media (max-width: 640px) {
  .session-details {
    flex-direction: column;
    gap: 0.75rem;
    align-items: flex-start;
  }
  
  .header-center h1 {
    font-size: 1rem;
  }
}
</style>
