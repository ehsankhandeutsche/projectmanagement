export type RoleId = 'super_admin' | 'project_manager' | 'team_member'

export interface Role {
  label: string
  badge: string
  color: string
  bg: string
  name: string
}

export type ModuleId = 'dashboard' | 'projects' | 'tasks' | 'team' | 'reports' | 'guide'

export type ColumnId = 'todo' | 'inprogress' | 'review' | 'done'

export interface KanbanTask {
  id: string
  title: string
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  pColor: string
  pBg: string
  assignee: string
  aColor: string
  due: string
  tag: string
}

export type KanbanState = Record<ColumnId, KanbanTask[]>

export interface MyTask {
  id: string
  title: string
  meta: string
  urgent: boolean
}
