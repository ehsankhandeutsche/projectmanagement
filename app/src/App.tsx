import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Login from './components/Login'
import Dashboard from './views/Dashboard'
import Projects from './views/Projects'
import Kanban from './views/Kanban'
import Team from './views/Team'
import Reports from './views/Reports'
import UserGuide from './views/UserGuide'
import { api, type AppUser, type ReportsData, type TeamData } from './api'
import { useFetch } from './hooks'
import { loadUser, saveUser } from './session'
import { ErrorState, Loading } from './components/StateView'
import { greetingDate } from './i18n/format'
import type { ModuleId } from './types'

export default function App() {
  const { t, i18n } = useTranslation()
  const [user, setUser] = useState<AppUser | null>(() => loadUser())
  const [collapsed, setCollapsed] = useState(false)
  const [module, setModule] = useState<ModuleId>('dashboard')

  const handleLogin = useCallback((u: AppUser) => {
    saveUser(u)
    setUser(u)
    setModule('dashboard')
  }, [])

  const handleLogout = useCallback(() => {
    saveUser(null)
    setUser(null)
  }, [])

  const handleSwitchUser = useCallback((u: AppUser) => {
    saveUser(u)
    setUser(u)
  }, [])

  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  const subtitle =
    module === 'dashboard'
      ? t('pageSubtitle.dashboard', { name: user.name, date: greetingDate(i18n.language) })
      : t(`pageSubtitle.${module}`)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas">
      <Sidebar
        collapsed={collapsed}
        module={module}
        user={user}
        onNavigate={setModule}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          title={t(`pageTitle.${module}`)}
          subtitle={subtitle}
          user={user}
          onSwitchUser={handleSwitchUser}
          onLogout={handleLogout}
        />

        <main className="min-w-0 flex-1 overflow-y-auto p-[22px]">
          {module === 'dashboard' && <Dashboard user={user} />}
          {module === 'projects' && <Projects />}
          {module === 'tasks' && <Kanban userId={user.id} />}
          {module === 'team' && <TeamContainer />}
          {module === 'reports' && <ReportsContainer />}
          {module === 'guide' && <UserGuide />}
        </main>
      </div>
    </div>
  )
}

/** Fetch wrappers for the presentational Team / Reports components. */
function TeamContainer() {
  const { t } = useTranslation()
  const { data, loading, error, refetch } = useFetch<TeamData>(() => api.team(), [])
  if (loading) return <Loading label={t('common.loading')} />
  if (error || !data) return <ErrorState message={error ?? t('common.noData')} onRetry={refetch} />
  return <Team data={data} />
}

function ReportsContainer() {
  const { t } = useTranslation()
  const { data, loading, error, refetch } = useFetch<ReportsData>(() => api.reports(), [])
  if (loading) return <Loading label={t('common.loading')} />
  if (error || !data) return <ErrorState message={error ?? t('common.noData')} onRetry={refetch} />
  return <Reports data={data} />
}
