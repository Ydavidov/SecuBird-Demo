<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '../composables/useApi'
import { useSecuBird } from '../composables/useSecuBird'
import { initSecureMessaging, encryptMessage, decryptMessage, clearSecureMessaging, getCurrentSessionId } from '../composables/useSecureMessage'
import type { Session, Message } from '../types'
import ChatWindow from '../components/ChatWindow.vue'

const router = useRouter()
const api = useApi()
const secubird = useSecuBird()

// Agent state
const agentName = ref('')
const isNameSet = ref(false)

// Sessions state
const sessions = ref<Session[]>([])
const selectedSession = ref<Session | null>(null)
const decryptedMessages = ref<Message[]>([])
const pollingInterval = ref<number | null>(null)

// SDK state
const sdkStatus = ref<'loading' | 'ready' | 'error'>('loading')

const waitingSessions = computed(() => 
  sessions.value.filter(s => s.status === 'waiting')
)

const activeSessions = computed(() => 
  sessions.value.filter(s => s.status === 'active')
)

const closedSessions = computed(() => 
  sessions.value.filter(s => s.status === 'closed')
)

// Initialize SDK on mount
onMounted(async () => {
  const savedName = localStorage.getItem('secubird_agent_name')
  if (savedName) {
    agentName.value = savedName
    isNameSet.value = true
  }
  
  sdkStatus.value = 'loading'
  const success = await secubird.init()
  sdkStatus.value = success ? 'ready' : 'error'
  
  if (isNameSet.value) {
    startPolling()
  }
})

function setAgentName() {
  if (!agentName.value.trim()) return
  localStorage.setItem('secubird_agent_name', agentName.value.trim())
  isNameSet.value = true
  startPolling()
}

async function fetchSessions() {
  try {
    sessions.value = await api.getSessions()
    
    // Refresh selected session if exists
    if (selectedSession.value) {
      const updated = sessions.value.find(s => s.id === selectedSession.value!.id)
      if (updated) {
        selectedSession.value = updated
        await decodeMessages()
      }
    }
  } catch (err) {
    console.error('Failed to fetch sessions:', err)
  }
}

async function joinSession(session: Session) {
  if (sdkStatus.value !== 'ready') {
    alert('SDK not ready. Please wait.')
    return
  }
  
  try {
    // Initialize secure messaging for this session (handles login)
    initSecureMessaging(session.id)
    
    // Join the session via API
    const joined = await api.joinSession(session.id, agentName.value)
    selectedSession.value = joined
    await decodeMessages()
    
    await fetchSessions()
  } catch (err) {
    console.error('Failed to join session:', err)
    alert('Failed to join session. It may have been taken by another agent.')
    await fetchSessions()
  }
}

async function decodeMessages() {
  if (!selectedSession.value) {
    decryptedMessages.value = []
    return
  }
  
  // Only decode if we're in this session's context
  if (getCurrentSessionId() !== selectedSession.value.id) {
    decryptedMessages.value = selectedSession.value.messages
    return
  }
  
  const decoded: Message[] = []
  for (const msg of selectedSession.value.messages) {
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
}

async function sendMessage(content: string) {
  if (!selectedSession.value) return
  
  try {
    // Encrypt the message
    const encrypted = await encryptMessage(content)
    
    if (!encrypted) {
      console.error('Failed to encrypt message')
      return
    }
    
    await api.sendMessage(
      selectedSession.value.id,
      agentName.value,
      'agent',
      encrypted
    )
    await fetchSessions()
  } catch (err) {
    console.error('Failed to send message:', err)
  }
}

async function closeSession() {
  if (!selectedSession.value) return
  
  try {
    await api.closeSession(selectedSession.value.id)
    await fetchSessions()
  } catch (err) {
    console.error('Failed to close session:', err)
  }
}

async function selectSession(session: Session) {
  // Initialize secure messaging for the selected session
  // initSecureMessaging handles logout/login and sets currentSessionId
  initSecureMessaging(session.id)
  
  selectedSession.value = session
  await decodeMessages()
}

function deselectSession() {
  selectedSession.value = null
  decryptedMessages.value = []
}

function startPolling() {
  fetchSessions()
  pollingInterval.value = window.setInterval(fetchSessions, 2000)
}

function stopPolling() {
  if (pollingInterval.value) {
    clearInterval(pollingInterval.value)
    pollingInterval.value = null
  }
}

function formatTime(timestamp: string) {
  const date = new Date(timestamp)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

onUnmounted(() => {
  stopPolling()
})
</script>

<template>
  <div class="agent-view">
    <header class="header">
      <button class="back-btn" @click="router.push('/')">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/>
          <polyline points="12 19 5 12 12 5"/>
        </svg>
        Back
      </button>
      
      <div class="header-center">
        <h1>Agent Dashboard</h1>
      </div>
      
      <div class="header-right">
        <span class="sdk-status" :class="sdkStatus">
          <span class="status-dot"></span>
          {{ sdkStatus === 'loading' ? 'Loading...' : sdkStatus === 'ready' ? 'E2E Ready' : 'SDK Error' }}
        </span>
        <div v-if="isNameSet" class="agent-badge">
          <span class="online-dot"></span>
          {{ agentName }}
        </div>
      </div>
    </header>
    
    <main class="main">
      <!-- SDK Loading -->
      <div v-if="sdkStatus === 'loading'" class="sdk-loading">
        <div class="spinner"></div>
        <p>Initializing SecuBird...</p>
      </div>
      
      <!-- Agent Name Setup -->
      <div v-else-if="!isNameSet" class="setup-container animate-fade-in">
        <div class="setup-card card">
          <div class="setup-header">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/>
              <line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
            <h2>Enter Your Agent Name</h2>
            <p class="text-secondary">This will be shown to clients you support</p>
          </div>
          
          <form @submit.prevent="setAgentName" class="setup-form">
            <input
              v-model="agentName"
              type="text"
              class="input"
              placeholder="Your agent name"
              required
            />
            <button type="submit" class="btn btn-primary">
              Start Working
            </button>
          </form>
        </div>
      </div>
      
      <!-- Dashboard -->
      <div v-else class="dashboard animate-fade-in">
        <!-- Sessions List -->
        <aside class="sidebar">
          <div class="sidebar-section">
            <h3 class="sidebar-title">
              <span class="dot dot-warning animate-pulse"></span>
              Waiting ({{ waitingSessions.length }})
            </h3>
            <div class="session-list">
              <div
                v-for="session in waitingSessions"
                :key="session.id"
                class="session-item waiting"
                @click="joinSession(session)"
              >
                <div class="session-item-header">
                  <span class="client-name">{{ session.clientName }}</span>
                  <span class="session-time">{{ formatTime(session.createdAt) }}</span>
                </div>
                <p class="session-subject">{{ session.subject }}</p>
                <span class="join-hint">🔒 Click to join (secured)</span>
              </div>
              <div v-if="waitingSessions.length === 0" class="empty-list">
                No waiting sessions
              </div>
            </div>
          </div>
          
          <div class="sidebar-section">
            <h3 class="sidebar-title">
              <span class="dot dot-success"></span>
              Active ({{ activeSessions.length }})
            </h3>
            <div class="session-list">
              <div
                v-for="session in activeSessions"
                :key="session.id"
                class="session-item active"
                :class="{ selected: selectedSession?.id === session.id }"
                @click="selectSession(session)"
              >
                <div class="session-item-header">
                  <span class="client-name">{{ session.clientName }}</span>
                  <span class="session-time">{{ formatTime(session.createdAt) }}</span>
                </div>
                <p class="session-subject">{{ session.subject }}</p>
                <div class="session-meta">
                  <span class="agent-tag" v-if="session.agentName === agentName">Your session</span>
                  <span class="encryption-indicator" v-if="getCurrentSessionId() === session.id">🔓</span>
                </div>
              </div>
              <div v-if="activeSessions.length === 0" class="empty-list">
                No active sessions
              </div>
            </div>
          </div>
          
          <div class="sidebar-section collapsed">
            <h3 class="sidebar-title">
              <span class="dot dot-muted"></span>
              Closed ({{ closedSessions.length }})
            </h3>
          </div>
        </aside>
        
        <!-- Chat Area -->
        <div class="chat-panel">
          <div v-if="!selectedSession" class="no-session">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <h3>No Session Selected</h3>
            <p>Join a waiting session to start a secure conversation</p>
          </div>
          
          <template v-else>
            <div class="chat-header">
              <div class="chat-header-info">
                <button class="back-btn-mobile" @click="deselectSession">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"/>
                    <polyline points="12 19 5 12 12 5"/>
                  </svg>
                </button>
                <div>
                  <h3>{{ selectedSession.clientName }}</h3>
                  <p class="text-sm text-secondary">{{ selectedSession.subject }}</p>
                </div>
              </div>
              <div class="chat-header-actions">
                <div class="encryption-badge" v-if="getCurrentSessionId() === selectedSession.id">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  E2E Encrypted
                </div>
                <span class="badge" :class="`badge-${selectedSession.status}`">
                  <span class="badge-dot"></span>
                  {{ selectedSession.status }}
                </span>
                <button 
                  v-if="selectedSession.status === 'active' && selectedSession.agentName === agentName"
                  @click="closeSession"
                  class="btn btn-secondary btn-sm"
                >
                  Close Session
                </button>
              </div>
            </div>
            
            <div class="chat-body">
              <ChatWindow
                :messages="decryptedMessages"
                :current-user="agentName"
                user-type="agent"
                :disabled="selectedSession.status === 'closed' || selectedSession.agentName !== agentName"
                :placeholder="selectedSession.agentName !== agentName ? 'This session belongs to another agent' : 'Type your response...'"
                @send="sendMessage"
              />
            </div>
          </template>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.agent-view {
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
  display: flex;
  align-items: center;
  gap: 0.75rem;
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

.agent-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-weight: 500;
}

.online-dot {
  width: 8px;
  height: 8px;
  background: var(--success);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--success);
}

.main {
  flex: 1;
  display: flex;
  flex-direction: column;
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

/* Setup */
.setup-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.setup-card {
  width: 100%;
  max-width: 400px;
}

.setup-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.setup-header svg {
  color: var(--accent);
  margin-bottom: 1rem;
}

.setup-header h2 {
  margin-bottom: 0.5rem;
}

.setup-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Dashboard */
.dashboard {
  flex: 1;
  display: grid;
  grid-template-columns: 320px 1fr;
  min-height: 0;
}

.sidebar {
  background: var(--bg-secondary);
  border-right: 1px solid var(--border);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.sidebar-section {
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

.sidebar-section.collapsed {
  padding: 0.75rem 1rem;
}

.sidebar-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
}

.sidebar-section.collapsed .sidebar-title {
  margin-bottom: 0;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.dot-warning { background: var(--warning); }
.dot-success { background: var(--success); }
.dot-muted { background: var(--text-muted); }

.session-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.session-item {
  padding: 0.875rem;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
}

.session-item:hover {
  border-color: var(--border-light);
}

.session-item.selected {
  border-color: var(--accent);
  background: rgba(16, 185, 129, 0.05);
}

.session-item.waiting:hover {
  border-color: var(--warning);
}

.session-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.25rem;
}

.client-name {
  font-weight: 600;
  font-size: 0.95rem;
}

.session-time {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-family: 'JetBrains Mono', monospace;
}

.session-subject {
  font-size: 0.85rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.join-hint {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--warning);
  font-weight: 500;
}

.session-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.agent-tag {
  font-size: 0.7rem;
  color: var(--accent);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.encryption-indicator {
  font-size: 0.875rem;
}

.empty-list {
  padding: 1rem;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.875rem;
}

/* Chat Panel */
.chat-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.no-session {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  gap: 1rem;
  text-align: center;
  padding: 2rem;
}

.no-session svg {
  opacity: 0.3;
  color: var(--accent);
}

.no-session h3 {
  color: var(--text-secondary);
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.chat-header-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.chat-header-info h3 {
  font-size: 1rem;
  margin-bottom: 0.125rem;
}

.chat-header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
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

.btn-sm {
  padding: 0.5rem 1rem;
  font-size: 0.85rem;
}

.back-btn-mobile {
  display: none;
  padding: 0.5rem;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-secondary);
  cursor: pointer;
}

.chat-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

@media (max-width: 768px) {
  .dashboard {
    grid-template-columns: 1fr;
  }
  
  .sidebar {
    display: none;
  }
  
  .dashboard:has(.no-session) .sidebar {
    display: flex;
  }
  
  .dashboard:has(.no-session) .chat-panel {
    display: none;
  }
  
  .back-btn-mobile {
    display: flex;
  }
  
  .header-center h1 {
    font-size: 1rem;
  }
}
</style>
