import type { Session, Message } from '../types'

// Get the API base URL - use the current host for local network access
const getApiBase = () => {
  // In development with Vite proxy
  if (import.meta.env.DEV) {
    return ''
  }
  // In production, use the same host but port 3001
  return `http://${window.location.hostname}:3001`
}

const apiBase = getApiBase()

export function useApi() {
  // Create a new support session
  async function createSession(clientName: string, subject: string): Promise<Session> {
    const res = await fetch(`${apiBase}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientName, subject })
    })
    if (!res.ok) throw new Error('Failed to create session')
    return res.json()
  }

  // Get all sessions (optionally filtered by status)
  async function getSessions(status?: string): Promise<Session[]> {
    const url = status 
      ? `${apiBase}/api/sessions?status=${status}`
      : `${apiBase}/api/sessions`
    const res = await fetch(url)
    if (!res.ok) throw new Error('Failed to fetch sessions')
    return res.json()
  }

  // Get a specific session
  async function getSession(id: string): Promise<Session> {
    const res = await fetch(`${apiBase}/api/sessions/${id}`)
    if (!res.ok) throw new Error('Failed to fetch session')
    return res.json()
  }

  // Join a session as agent
  async function joinSession(id: string, agentName: string): Promise<Session> {
    const res = await fetch(`${apiBase}/api/sessions/${id}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentName })
    })
    if (!res.ok) throw new Error('Failed to join session')
    return res.json()
  }

  // Send a message
  async function sendMessage(
    sessionId: string,
    sender: string,
    senderType: 'client' | 'agent',
    content: string
  ): Promise<Message> {
    const res = await fetch(`${apiBase}/api/sessions/${sessionId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender, senderType, content })
    })
    if (!res.ok) throw new Error('Failed to send message')
    return res.json()
  }

  // Close a session
  async function closeSession(id: string): Promise<Session> {
    const res = await fetch(`${apiBase}/api/sessions/${id}/close`, {
      method: 'POST'
    })
    if (!res.ok) throw new Error('Failed to close session')
    return res.json()
  }

  return {
    createSession,
    getSessions,
    getSession,
    joinSession,
    sendMessage,
    closeSession
  }
}

