import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'

async function bootstrap() {
  if (import.meta.env.DEV) {
    const { worker } = await import('./mocks/browser')
    await worker.start({
      onUnhandledRequest: 'bypass',
    })
  }
}

void bootstrap().then(() => {
  const app = createApp(App)
  app.use(router)
  app.mount('#app')
})
