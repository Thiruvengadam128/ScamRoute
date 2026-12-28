import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout.jsx'

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const AnalysisResultPage = lazy(() => import('./pages/AnalysisResultPage.jsx'))
const AnalyzePage = lazy(() => import('./pages/AnalyzePage.jsx'))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const HistoryPage = lazy(() => import('./pages/HistoryPage.jsx'))
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'))
const LearnPage = lazy(() => import('./pages/LearnPage.jsx'))
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'))
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'))
const ResponsePage = lazy(() => import('./pages/ResponsePage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))

function App() {
  return (
    <Suspense fallback={<div className="route-loading" role="status">Loading ScamRoute…</div>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/analyze/url" element={<AnalyzePage />} />
          <Route path="/analyze" element={<AnalyzePage />} />
          <Route path="/analysis/:id" element={<AnalysisResultPage />} />
          <Route path="/response/:id" element={<ResponsePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/learn" element={<LearnPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/analysis" element={<Navigate to="/analyze" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

export default App
