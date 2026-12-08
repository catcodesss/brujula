import { BrowserRouter } from 'react-router-dom'
import { AppRoutes } from './AppRoutes'
import { SessionProvider } from './SessionContext'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <SessionProvider>
        <AppRoutes />
      </SessionProvider>
    </BrowserRouter>
  )
}
