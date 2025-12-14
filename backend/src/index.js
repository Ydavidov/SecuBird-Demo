import express from 'express'
import cors from 'cors'
import { v4 as uuidv4 } from 'uuid'

const app = express()
const PORT = 3001

app.use(cors())
app.use(express.json())

// In-memory storage
const sessions = new Map()

// Session statuses
const SessionStatus = {
  WAITING: 'waiting',    // Client started, waiting for agent
  ACTIVE: 'active',      // Agent joined, conversation ongoing
  CLOSED: 'closed'       // Session ended
}

// Create a new support session (Client)
app.post('/api/sessions', (req, res) => {
  const { clientName, subject } = req.body
  
  if (!clientName || !subject) {
    return res.status(400).json({ error: 'clientName and subject are required' })
  }

  const session = {
    id: uuidv4(),
    clientName,
    subject,
    status: SessionStatus.WAITING,
    messages: [],
    createdAt: new Date().toISOString(),
    agentName: null
  }

  sessions.set(session.id, session)
  console.log(`[NEW SESSION] ${session.id} - ${clientName}: ${subject}`)
  
  res.status(201).json(session)
})

// Get all open sessions (Agent polling)
app.get('/api/sessions', (req, res) => {
  const { status } = req.query
  
  let filteredSessions = Array.from(sessions.values())
  
  if (status) {
    filteredSessions = filteredSessions.filter(s => s.status === status)
  }
  
  // Sort by creation date, newest first
  filteredSessions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  
  res.json(filteredSessions)
})

// Get a specific session
app.get('/api/sessions/:id', (req, res) => {
  const session = sessions.get(req.params.id)
  
  if (!session) {
    return res.status(404).json({ error: 'Session not found' })
  }
  
  res.json(session)
})

// Join a session as agent
app.post('/api/sessions/:id/join', (req, res) => {
  const session = sessions.get(req.params.id)
  const { agentName } = req.body
  
  if (!session) {
    return res.status(404).json({ error: 'Session not found' })
  }
  
  if (!agentName) {
    return res.status(400).json({ error: 'agentName is required' })
  }
  
  if (session.status !== SessionStatus.WAITING) {
    return res.status(400).json({ error: 'Session is not available to join' })
  }
  
  session.status = SessionStatus.ACTIVE
  session.agentName = agentName
  
  // Add system message
  session.messages.push({
    id: uuidv4(),
    sender: 'system',
    content: `${agentName} has joined the conversation`,
    timestamp: new Date().toISOString()
  })
  
  console.log(`[AGENT JOINED] ${session.id} - Agent: ${agentName}`)
  
  res.json(session)
})

// Send a message to a session
app.post('/api/sessions/:id/messages', (req, res) => {
  const session = sessions.get(req.params.id)
  const { sender, senderType, content } = req.body
  
  if (!session) {
    return res.status(404).json({ error: 'Session not found' })
  }
  
  if (!sender || !senderType || !content) {
    return res.status(400).json({ error: 'sender, senderType, and content are required' })
  }
  
  if (session.status === SessionStatus.CLOSED) {
    return res.status(400).json({ error: 'Session is closed' })
  }
  
  const message = {
    id: uuidv4(),
    sender,
    senderType, // 'client' or 'agent'
    content,
    timestamp: new Date().toISOString()
  }
  
  session.messages.push(message)
  console.log(`[MESSAGE] ${session.id} - ${sender}: ${content.substring(0, 50)}...`)
  
  res.status(201).json(message)
})

// Close a session
app.post('/api/sessions/:id/close', (req, res) => {
  const session = sessions.get(req.params.id)
  
  if (!session) {
    return res.status(404).json({ error: 'Session not found' })
  }
  
  session.status = SessionStatus.CLOSED
  
  session.messages.push({
    id: uuidv4(),
    sender: 'system',
    content: 'This session has been closed',
    timestamp: new Date().toISOString()
  })
  
  console.log(`[SESSION CLOSED] ${session.id}`)
  
  res.json(session)
})

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', sessions: sessions.size })
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║       SecuBird Support Ticket Backend             ║
╠═══════════════════════════════════════════════════╣
║  Server running on http://0.0.0.0:${PORT}            ║
║  Ready for connections from local network         ║
╚═══════════════════════════════════════════════════╝
  `)
})




