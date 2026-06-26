// Lightweight API client for the ProjectHub Laravel backend.
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(options.headers ?? {}) },
    ...options,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) message = body.message
    } catch {
      /* ignore non-JSON error bodies */
    }
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

export const api = {
  login: (email: string, password: string) =>
    request<{ user: AppUser }>('/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  users: () => request<{ users: AppUser[] }>('/users'),
  dashboard: (userId: number) => request<DashboardData>(`/dashboard?user_id=${userId}`),
  projects: () => request<{ projects: ProjectCard[] }>('/projects'),
  team: () => request<TeamData>('/team'),
  notifications: (userId: number) => request<NotificationData>(`/notifications?user_id=${userId}`),
  reports: () => request<ReportsData>('/reports'),
  board: (projectId = 1) => request<BoardData>(`/tasks?project_id=${projectId}`),
  moveTask: (id: number, category: ColumnKey, userId: number) =>
    request<{ ok: boolean }>(`/tasks/${id}/move?user_id=${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ category }),
    }),
  toggleTask: (id: number) => request<{ done: boolean }>(`/tasks/${id}/toggle`, { method: 'PATCH' }),
}

// ---- Shared API response types ----
export interface AppUser {
  id: number
  name: string
  firstName: string
  email: string
  initials: string
  color: string
  role: string
  roleLabel: string
  roleBadge: string
  roleColor: string
  jobTitle: string
  department: string
}

export interface DashboardData {
  stats: {
    activeProjects: { value: number; newThisMonth: number }
    dueToday: { value: number; overdue: number }
    teamMembers: { value: number; online: number }
    sprint: { value: number; sprintName: string | null; daysLeft: number }
  }
  myTasks: {
    items: { id: number; title: string; due: string | null; done: boolean; urgent: boolean }[]
    completed: number
    total: number
  }
  activity: { initials: string; color: string; name: string; action: string; target: string; at: string }[]
  health: { name: string; pct: number; statusKey: string; valueColor: string; statusBg: string; from: string; to: string }[]
  workload: {
    id: number
    initials: string
    name: string
    color: string
    tasks: number
    pct: number
    tagKey: string
    tagColor: string
    tagBg: string
    you: boolean
  }[]
}

export interface ProjectCard {
  id: number
  code: string
  color: string
  name: string
  category: string | null
  pmName: string
  statusKey: string
  statusBg: string
  statusColor: string
  progress: number
  progressColor: string
  barFrom: string
  barTo: string
  budget: { used: string; total: string; pct: number; remaining: string; dueDate: string | null }
  milestones: { label: string; state: 'done' | 'active' | 'todo' }[]
  team: { initials: string; color: string; name: string; isLead: boolean; jobTitle: string }[]
  note: { key: 'paused' | 'deadlineRisk'; bg: string; color: string } | null
  faded: boolean
}

export type ColumnKey = 'todo' | 'in_progress' | 'review' | 'done'

export interface BoardCard {
  id: number
  title: string
  priority: string
  pColor: string
  pBg: string
  assignee: string
  aColor: string
  due: string
  tag: string
}

export interface BoardData {
  columns: { key: ColumnKey; title: string; tasks: BoardCard[] }[]
  total: number
}

export interface NotificationData {
  items: { title: string; body: string; at: string; bg: string; accent: string; read: boolean }[]
  unread: number
}

export interface TeamMember {
  id: number
  initials: string
  name: string
  color: string
  role: string
  roleKey: string
  jobTitle: string
  department: string
  email: string
  status: 'online' | 'away' | 'offline'
  activeTasks: number
  capacityPct: number
  team: string
}

export interface TeamData {
  summary: { totalMembers: number; online: number; onLeave: number; teams: number }
  members: TeamMember[]
}

export interface ReportsData {
  summary: {
    key: 'avgVelocity' | 'completion' | 'budgetUsed' | 'avgCycleTime'
    unit: 'pts' | 'pct' | 'd'
    valueNum: number
    deltaKey: 'vsLast' | 'thisSprint' | 'onPlan' | 'faster'
    deltaValue: number | null
    deltaPositive: boolean
    icon: 'velocity' | 'completion' | 'budget' | 'cycle'
  }[]
  burndown: { day: string; ideal: number; actual: number | null }[]
  velocity: { sprint: string; committed: number; completed: number }[]
  budget: { project: string; allocated: number; spent: number; color: string }[]
  taskDistribution: { key: string; label: string; value: number; color: string }[]
}
