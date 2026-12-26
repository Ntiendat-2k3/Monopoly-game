import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { guardPage } from './guard'
import { watchInstall } from './install'
import { loadGame, loadScene, loadSdk } from './load'
import { maySignedIn } from './net/auth'

// Vào thẳng phòng: tải mọi gói cùng lúc, không chờ dựng xong màn hình.
if (/[?&](room|create)=/.test(location.search) && maySignedIn()) for (const load of [loadGame, loadSdk, loadScene]) void load().catch(() => {})

guardPage()
watchInstall()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
