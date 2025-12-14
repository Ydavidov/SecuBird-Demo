<script setup lang="ts">
import { computed } from 'vue'
import type { Message } from '../types'

const props = defineProps<{
  message: Message
  isOwn: boolean
}>()

const isSystem = computed(() => props.message.senderType === 'system' || props.message.sender === 'system')

const formattedTime = computed(() => {
  const date = new Date(props.message.timestamp)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
})
</script>

<template>
  <div 
    class="message-bubble"
    :class="{
      'own': isOwn && !isSystem,
      'system': isSystem,
      'client': message.senderType === 'client' && !isOwn,
      'agent': message.senderType === 'agent' && !isOwn
    }"
  >
    <div v-if="isSystem" class="system-message">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="16" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12.01" y2="8"/>
      </svg>
      {{ message.content }}
    </div>
    
    <template v-else>
      <div class="bubble">
        <div class="sender" v-if="!isOwn">{{ message.sender }}</div>
        <div class="content">{{ message.content }}</div>
        <div class="time">{{ formattedTime }}</div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.message-bubble {
  display: flex;
  max-width: 80%;
}

.message-bubble.own {
  align-self: flex-end;
}

.message-bubble:not(.own):not(.system) {
  align-self: flex-start;
}

.message-bubble.system {
  align-self: center;
  max-width: 100%;
}

.bubble {
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  position: relative;
}

.message-bubble.own .bubble {
  background: var(--accent);
  color: #000;
  border-bottom-right-radius: 4px;
}

.message-bubble.client .bubble {
  background: var(--msg-client);
  border-bottom-left-radius: 4px;
}

.message-bubble.agent .bubble {
  background: var(--msg-agent);
  border: 1px solid var(--border);
  border-bottom-left-radius: 4px;
}

.sender {
  font-size: 0.75rem;
  font-weight: 600;
  margin-bottom: 0.25rem;
  opacity: 0.8;
}

.message-bubble.client .sender {
  color: #60a5fa;
}

.message-bubble.agent .sender {
  color: var(--accent);
}

.content {
  word-wrap: break-word;
  white-space: pre-wrap;
  line-height: 1.4;
}

.time {
  font-size: 0.65rem;
  opacity: 0.6;
  margin-top: 0.375rem;
  text-align: right;
}

.message-bubble.own .time {
  color: #000;
}

.system-message {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: var(--text-muted);
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 9999px;
}
</style>




