import { useCallback, useState } from 'react'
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
import type { ModuleId } from './types'

const PAGE_TITLES: Record<ModuleId, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  tasks: 'Kanban Board',
  team: 'Team',
  reports: 'Reports & Analytics',
  guide: 'User Guide',
}

export default function App() {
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

  const subtitle: Record<ModuleId, string> = {
    dashboard: `Welcome back, ${user.name} · ${new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })}`,
    projects: 'Track milestones, budgets and timelines across all projects',
    tasks: 'Drag task cards between columns to update their status',
    team: 'Manage team members, roles and availability',
    reports: 'Performance metrics, burndown charts and analytics',
    guide: 'New here? Learn ProjectHub end to end',
  }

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
          title={PAGE_TITLES[module]}
          subtitle={subtitle[module]}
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
  const { data, loading, error, refetch } = useFetch<TeamData>(() => api.team(), [])
  if (loading) return <Loading label="Loading team…" />
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />
  return <Team data={data} />
}

function ReportsContainer() {
  const { data, loading, error, refetch } = useFetch<ReportsData>(() => api.reports(), [])
  if (loading) return <Loading label="Loading reports…" />
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />
  return <Reports data={data} />
}
