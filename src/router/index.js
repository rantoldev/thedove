import { createRouter, createWebHistory } from 'vue-router'
import GameView from '../components/GameView.vue'

const routes = [
  { path: '/', name: 'game', component: GameView }
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
