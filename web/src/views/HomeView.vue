<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="home">
    <div class="bg-pattern"></div>
    
    <div class="content">
      <div class="hero">
        <div class="logo">
          <svg viewBox="0 0 100 100" class="logo-icon">
            <defs>
              <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#10b981"/>
                <stop offset="100%" style="stop-color:#059669"/>
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="45" fill="url(#logoGrad)"/>
            <path d="M30 45 L45 60 L70 35" stroke="white" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="logo-text">SecuBird</span>
        </div>
        
        <h1 class="title">Support Ticket System</h1>
        <p class="subtitle">Real-time client support with secure messaging</p>
      </div>
      
      <div class="cards">
        <div class="role-card client-card" @click="router.push('/client')">
          <div class="card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <h2>I'm a Client</h2>
          <p>Start a new support session and get help from our team</p>
          <span class="card-action">Start Session →</span>
        </div>
        
        <div class="role-card agent-card" @click="router.push('/agent')">
          <div class="card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
          </div>
          <h2>I'm an Agent</h2>
          <p>View and respond to open support tickets</p>
          <span class="card-action">Open Dashboard →</span>
        </div>
      </div>
      
      <div class="footer">
        <p class="mono text-muted text-sm">Demo Ticketing System • Local Network Mode</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.bg-pattern {
  position: absolute;
  inset: 0;
  background: 
    radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.08) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(16, 185, 129, 0.05) 0%, transparent 50%);
}

.content {
  position: relative;
  z-index: 1;
  padding: 2rem;
  max-width: 900px;
  width: 100%;
}

.hero {
  text-align: center;
  margin-bottom: 3rem;
}

.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.logo-icon {
  width: 48px;
  height: 48px;
}

.logo-text {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--accent);
  letter-spacing: -0.02em;
}

.title {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
  background: linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.subtitle {
  font-size: 1.25rem;
  color: var(--text-secondary);
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-bottom: 3rem;
}

.role-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 2rem;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.role-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--accent);
  transform: scaleX(0);
  transition: transform 0.3s ease;
}

.role-card:hover {
  transform: translateY(-4px);
  border-color: var(--border-light);
  box-shadow: 0 20px 40px -20px rgba(0, 0, 0, 0.5);
}

.role-card:hover::before {
  transform: scaleX(1);
}

.card-icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(16, 185, 129, 0.1);
  border-radius: var(--radius);
  color: var(--accent);
  margin-bottom: 1.25rem;
}

.role-card h2 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.role-card p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}

.card-action {
  color: var(--accent);
  font-weight: 500;
  transition: color 0.2s ease;
}

.role-card:hover .card-action {
  color: var(--accent-hover);
}

.footer {
  text-align: center;
}

@media (max-width: 640px) {
  .title {
    font-size: 2rem;
  }
  
  .cards {
    grid-template-columns: 1fr;
  }
}
</style>




