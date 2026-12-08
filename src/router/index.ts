import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: 'Amigo Oculto da Marrecada' },
    },
    {
      path: '/sorteio/:adminToken',
      name: 'organizer',
      component: () => import('@/views/OrganizerView.vue'),
      props: true,
      meta: { title: 'Painel do Organizador — Amigo Oculto da Marrecada' },
    },
    {
      path: '/revelar/:revealToken',
      name: 'reveal',
      component: () => import('@/views/RevealView.vue'),
      props: true,
      meta: { title: 'Seu Papelzinho — Amigo Oculto da Marrecada' },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  if (typeof document !== 'undefined' && typeof to.meta.title === 'string') {
    document.title = to.meta.title
  }
})
