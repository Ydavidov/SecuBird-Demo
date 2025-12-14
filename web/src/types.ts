export interface Message {
  id: string
  sender: string
  senderType?: 'client' | 'agent' | 'system'
  content: string
  timestamp: string
}

export interface Session {
  id: string
  clientName: string
  subject: string
  status: 'waiting' | 'active' | 'closed'
  messages: Message[]
  createdAt: string
  agentName: string | null
}




