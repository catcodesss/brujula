import { Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { ComparePage } from '../features/compare/ComparePage'
import { ExplorePage } from '../features/explore/ExplorePage'
import { HistoryPage } from '../features/history/HistoryPage'
import { PrivacyPage } from '../features/privacy/PrivacyPage'
import { ProPage } from '../features/pro/ProPage'
import { HomePage } from './HomePage'
import { NotFoundPage } from './NotFoundPage'
import { AboutPage } from './AboutPage'

export function AppRoutes() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explorar" element={<ExplorePage />} />
        <Route path="/profesional" element={<ProPage />} />
        <Route path="/comparar" element={<ComparePage />} />
        <Route path="/historial" element={<HistoryPage />} />
        <Route path="/privacidad" element={<PrivacyPage />} />
        <Route path="/acerca" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  )
}
