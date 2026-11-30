import { route } from 'quasar/wrappers'
import {
  createRouter,
  createWebHistory
} from 'vue-router'

const routes = [
  {
    path: '/',
    component: () => import('pages/IndexPage.vue')
  }
]

export default route(function () {
  const router = createRouter({
    history: createWebHistory(),
    routes
  })

  return router
})