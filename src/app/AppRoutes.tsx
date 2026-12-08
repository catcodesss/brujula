import { Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { ExplorePage } from '../features/explore/ExplorePage'
import { HistoryPage } from '../features/history/HistoryPage'
import { PrivacyPage } from '../features/privacy/PrivacyPage'
import { HomePage } from './HomePage'
import { NotFoundPage } from './NotFoundPage'
import { PendingPage } from './PendingPage'

export function AppRoutes() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explorar" element={<ExplorePage />} />
        <Route
          path="/profesional"
          element={<PendingPage title="Espacio profesional" phase="09" />}
        />
        <Route path="/historial" element={<HistoryPage />} />
        <Route path="/privacidad" element={<PrivacyPage />} />
        <Route
          path="/acerca"
          element={<PendingPage title="Acerca de" phase="11" />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  )
}
