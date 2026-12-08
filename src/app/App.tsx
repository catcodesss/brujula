import { BrowserRouter } from 'react-router-dom'
import { AppRoutes } from './AppRoutes'
import { SessionProvider } from './SessionContext'

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <AppRoutes />
      </SessionProvider>
    </BrowserRouter>
  )
}
