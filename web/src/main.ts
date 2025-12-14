import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import ClientView from './views/ClientView.vue'
import AgentView from './views/AgentView.vue'

import './styles/main.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/client', name: 'client', component: ClientView },
    { path: '/agent', name: 'agent', component: AgentView }
  ]
})

const app = createApp(App)
app.use(router)
app.mount('#app')




