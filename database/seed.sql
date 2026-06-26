-- ============================================================
--  ProjectHub — Dashboard-slice seed data
--  Populates the tables surfaced by the ProjectHub UI:
--  organization, users, projects, members, milestones,
--  sprints, task statuses, tasks, assignees, notifications,
--  and an activity feed. Password for every user is "password".
--  Idempotent: clears the seeded tables before inserting.
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE task_activity;
TRUNCATE TABLE task_label_map;
TRUNCATE TABLE task_labels;
TRUNCATE TABLE task_assignees;
TRUNCATE TABLE tasks;
TRUNCATE TABLE task_statuses;
TRUNCATE TABLE milestones;
TRUNCATE TABLE sprints;
TRUNCATE TABLE project_members;
TRUNCATE TABLE projects;
TRUNCATE TABLE notifications;
TRUNCATE TABLE users;
TRUNCATE TABLE organizations;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Organization ----------
INSERT INTO organizations (id, name, slug, primary_color, plan_id, owner_id, is_active)
VALUES (1, 'Pearls Inc.', 'pearls', '#1B2D4F',
        (SELECT id FROM subscription_plans WHERE name = 'professional'), NULL, 1);

-- ---------- Users (password = "password") ----------
INSERT INTO users
  (id, organization_id, email, password_hash, first_name, last_name, job_title, department, role, is_active, email_verified_at, last_login_at)
VALUES
  (1, 1, 'admin@pearls.test',  '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Admin',  'User',  'System Administrator',    'IT',          'super_admin',     1, NOW(), NOW() - INTERVAL 5 MINUTE),
  (2, 1, 'morgan@pearls.test', '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Morgan', 'Chen',  'Senior Project Manager',  'PMO',         'project_manager', 1, NOW(), NOW() - INTERVAL 2 MINUTE),
  (3, 1, 'jordan@pearls.test', '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Jordan', 'Lee',   'Software Engineer',       'Engineering', 'team_member',     1, NOW(), NOW() - INTERVAL 1 HOUR),
  (4, 1, 'sarah@pearls.test',  '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Sarah',  'Kim',   'Design Lead',             'Design',      'project_manager', 1, NOW(), NOW() - INTERVAL 12 MINUTE),
  (5, 1, 'john@pearls.test',   '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'John',   'Lopez', 'Backend Engineer',        'Engineering', 'team_member',     1, NOW(), NOW() - INTERVAL 40 MINUTE),
  (6, 1, 'alex@pearls.test',   '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Alex',   'Lin',   'Frontend Engineer',       'Engineering', 'team_member',     1, NOW(), NOW() - INTERVAL 8 MINUTE),
  (7, 1, 'mike@pearls.test',   '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Mike',   'Ross',  'Security Engineer',       'Security',    'team_member',     1, NOW(), NOW() - INTERVAL 3 HOUR),
  (8, 1, 'emma@pearls.test',   '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Emma',   'Watson','QA Engineer',             'Quality',     'team_member',     1, NOW(), NOW() - INTERVAL 2 HOUR),
  (9, 1, 'raj@pearls.test',    '$2y$12$kMFQDfwxEb1Xn5RMgfK5kOUD8jEbggjwGWz6MIFp7OR3PfkBf.mo2', 'Raj',    'Patel', 'DevOps Engineer',         'Engineering', 'team_member',     1, NOW(), NOW() - INTERVAL 6 HOUR);

-- Backfill organization owner now that users exist
UPDATE organizations SET owner_id = 1 WHERE id = 1;

-- ---------- Projects ----------
INSERT INTO projects
  (id, organization_id, name, description, methodology, status, priority, start_date, end_date, budget, budget_spent, category, color, owner_id, created_by)
VALUES
  (1, 1, 'Pearls PM System – Phase 1', 'Internal development of the Pearls project management platform.', 'agile_scrum', 'active',  'high',     '2026-03-01', '2026-09-30', 65000.00, 48200.00, 'Internal Development', '#1B2D4F', 2, 2),
  (2, 1, 'Client Portal Redesign',     'Customer-facing portal redesign for Acme Corp.',                    'agile_kanban','active',  'high',     '2026-04-01', '2026-08-15', 28000.00, 22100.00, 'Acme Corp.',           '#D97706', 4, 2),
  (3, 1, 'Mobile App MVP',             'Cross-platform mobile MVP for TechStart Inc.',                      'hybrid',      'on_hold', 'medium',   '2026-05-01', '2026-12-31', 45000.00,  8500.00, 'TechStart Inc.',       '#64748B', 7, 2),
  (4, 1, 'Delta API Platform',         'Public API platform and developer portal.',                        'agile_scrum', 'active',  'high',     '2026-02-01', '2026-10-31', 90000.00, 61000.00, 'Platform',             '#2563EB', 2, 2),
  (5, 1, 'Epsilon CRM',                'CRM integration and data migration.',                               'agile_scrum', 'active',  'medium',   '2026-03-15', '2026-11-30', 52000.00, 24000.00, 'Sales Ops',            '#F59E0B', 4, 2),
  (6, 1, 'Gamma Analytics',            'Analytics dashboard and reporting warehouse.',                      'agile_kanban','active',  'critical', '2026-05-20', '2026-12-15', 38000.00,  9000.00, 'Data',                 '#EF4444', 7, 2);

-- ---------- Project members ----------
INSERT INTO project_members (project_id, user_id, role, allocation_pct) VALUES
  (1, 2, 'project_manager', 60), (1, 4, 'team_member', 80), (1, 5, 'team_member', 100), (1, 6, 'team_member', 100), (1, 7, 'team_member', 50),
  (2, 4, 'project_manager', 70), (2, 6, 'team_member', 80),
  (3, 7, 'project_manager', 40),
  (4, 2, 'project_manager', 40), (4, 5, 'team_member', 100), (4, 6, 'team_member', 60),
  (5, 4, 'project_manager', 50), (5, 8, 'team_member', 90),
  (6, 7, 'project_manager', 60), (6, 9, 'team_member', 100);

-- ---------- Milestones (active = earliest 'pending') ----------
INSERT INTO milestones (project_id, name, due_date, status, achieved_at, created_by) VALUES
  (1, 'Kickoff',     '2026-04-15', 'achieved', '2026-04-14 16:00:00', 2),
  (1, 'Design',      '2026-05-15', 'achieved', '2026-05-15 12:00:00', 2),
  (1, 'Development', '2026-07-15', 'pending',   NULL,                  2),
  (1, 'QA',          '2026-08-15', 'pending',   NULL,                  2),
  (1, 'Launch',      '2026-09-30', 'pending',   NULL,                  2),
  (2, 'Discovery',   '2026-05-01', 'achieved', '2026-05-01 10:00:00', 4),
  (2, 'UX',          '2026-06-20', 'pending',   NULL,                  4),
  (2, 'Development', '2026-07-20', 'pending',   NULL,                  4),
  (2, 'QA',          '2026-08-05', 'pending',   NULL,                  4),
  (2, 'Deploy',      '2026-08-15', 'pending',   NULL,                  4),
  (3, 'Scoping',     '2026-06-01', 'achieved', '2026-06-01 09:00:00', 7),
  (3, 'Design',      '2026-07-01', 'pending',   NULL,                  7),
  (3, 'Backend',     '2026-09-01', 'pending',   NULL,                  7),
  (3, 'Frontend',    '2026-10-15', 'pending',   NULL,                  7),
  (3, 'Launch',      '2026-12-31', 'pending',   NULL,                  7);

-- ---------- Sprints (Sprint 4 active on project 1) ----------
INSERT INTO sprints (id, project_id, name, goal, status, start_date, end_date, velocity, created_by, completed_at) VALUES
  (1, 1, 'Sprint 1', 'Foundations & auth',        'completed', '2026-05-04', '2026-05-17', 28.00, 2, '2026-05-17 18:00:00'),
  (2, 1, 'Sprint 2', 'Project & task modules',    'completed', '2026-05-18', '2026-05-31', 34.00, 2, '2026-05-31 18:00:00'),
  (3, 1, 'Sprint 3', 'Dashboards & reporting',    'completed', '2026-06-01', '2026-06-14', 31.00, 2, '2026-06-14 18:00:00'),
  (4, 1, 'Sprint 4', 'Kanban & collaboration',    'active',    '2026-06-15', '2026-06-30', NULL,  2, NULL);

-- ---------- Task statuses (Kanban columns) ----------
-- Project 1 board: ids 1-4
INSERT INTO task_statuses (id, project_id, name, color, category, sort_order) VALUES
  (1, 1, 'Backlog',     '#64748B', 'todo',        0),
  (2, 1, 'In Progress', '#2563EB', 'in_progress', 1),
  (3, 1, 'In Review',   '#D97706', 'review',      2),
  (4, 1, 'Done',        '#16A34A', 'done',        3),
-- Project 4 board (for personal "My Tasks"): ids 5-8
  (5, 4, 'Backlog',     '#64748B', 'todo',        0),
  (6, 4, 'In Progress', '#2563EB', 'in_progress', 1),
  (7, 4, 'In Review',   '#D97706', 'review',      2),
  (8, 4, 'Done',        '#16A34A', 'done',        3);

-- ---------- Tasks (Project 1 Kanban board) ----------
INSERT INTO tasks (id, project_id, sprint_id, task_status_id, title, type, priority, progress_pct, due_date, estimated_hours, created_by, sort_order) VALUES
  (1,  1, 4, 1, 'Design system audit & component inventory', 'task', 'high',     0,   '2026-06-28', 12, 2, 0),
  (2,  1, 4, 1, 'API endpoint documentation',                'task', 'medium',   0,   '2026-06-30',  8, 2, 1),
  (3,  1, 4, 1, 'Security penetration testing',              'task', 'critical', 10,  '2026-06-27', 16, 2, 2),
  (4,  1, 4, 1, 'Set up CI/CD pipeline configuration',       'task', 'low',      0,   '2026-07-05', 10, 2, 3),
  (5,  1, 4, 2, 'Dashboard UI implementation',               'task', 'high',     50,  '2026-07-02', 20, 2, 0),
  (6,  1, 4, 2, 'Database schema migration v2',              'task', 'critical', 60,  '2026-06-29', 14, 2, 1),
  (7,  1, 4, 2, 'User role permissions matrix',              'task', 'high',     45,  '2026-06-30', 12, 2, 2),
  (8,  1, 4, 3, 'Authentication flow redesign',              'task', 'high',     85,  '2026-06-26', 18, 2, 0),
  (9,  1, 4, 3, 'Mobile responsiveness fixes',               'task', 'medium',   80,  '2026-06-27', 10, 2, 1),
  (10, 1, 4, 4, 'Project requirements gathering',            'task', 'high',     100, '2026-06-20', 10, 2, 0),
  (11, 1, 4, 4, 'Wireframe & prototype approval',            'task', 'medium',   100, '2026-06-22',  8, 2, 1),
  (12, 1, 4, 4, 'Tech stack finalization',                   'task', 'low',      100, '2026-06-21',  6, 2, 2),
-- Personal "My Tasks" for Morgan (project 4), one already done
  (13, 4, NULL, 5, 'Review sprint backlog items',            'task', 'high',     20,  '2026-06-26',  3, 2, 0),
  (14, 4, NULL, 5, 'Approve design mockups from Sarah',      'task', 'high',     0,   '2026-06-26',  2, 2, 1),
  (15, 4, NULL, 5, 'Update project timeline in system',      'task', 'medium',   0,   '2026-06-27',  2, 2, 2),
  (16, 4, NULL, 8, 'Prepare team standup notes',             'task', 'low',      100, '2026-06-26',  1, 2, 3),
  (17, 4, NULL, 5, 'Write Q3 progress report',               'task', 'medium',   0,   '2026-06-29',  5, 2, 4);

-- ---------- Task assignees ----------
INSERT INTO task_assignees (task_id, user_id, assigned_by) VALUES
  (1, 4, 2), (2, 5, 2), (3, 7, 2), (4, 6, 2),
  (5, 6, 2), (6, 5, 2), (7, 7, 2),
  (8, 4, 2), (9, 6, 2),
  (10, 7, 2), (11, 4, 2), (12, 5, 2),
  (13, 2, 2), (14, 2, 2), (15, 2, 2), (16, 2, 2), (17, 2, 2);

-- ---------- Task labels (Kanban card tags) ----------
INSERT INTO task_labels (id, project_id, name, color) VALUES
  (1, 1, 'Design',   '#6366F1'),
  (2, 1, 'Backend',  '#10B981'),
  (3, 1, 'Security', '#EF4444'),
  (4, 1, 'DevOps',   '#0EA5E9'),
  (5, 1, 'Frontend', '#F59E0B'),
  (6, 1, 'Auth',     '#8B5CF6'),
  (7, 1, 'Planning', '#64748B');

INSERT INTO task_label_map (task_id, label_id) VALUES
  (1, 1), (2, 2), (3, 3), (4, 4),
  (5, 5), (6, 2), (7, 6),
  (8, 6), (9, 5),
  (10, 7), (11, 1), (12, 7);

-- ---------- Notifications (for Morgan) ----------
INSERT INTO notifications (user_id, type, title, body, entity_type, entity_id, is_read, created_at) VALUES
  (2, 'budget_alert',         'Budget Alert',        'Alpha project reached 85% of budget',          'project', 1, 0, NOW() - INTERVAL 5 MINUTE),
  (2, 'task_assigned',        'Task Assigned',       'Security testing task assigned to you',        'task',    3, 0, NOW() - INTERVAL 1 HOUR),
  (2, 'milestone_completed',  'Milestone Completed', 'Design phase signed off for Phase 1',          'project', 1, 0, NOW() - INTERVAL 3 HOUR);

-- ---------- Activity feed (task_activity) ----------
INSERT INTO task_activity (task_id, user_id, action, old_value, new_value, created_at) VALUES
  (8,  4, 'status_changed', 'In Review',   'Done',        NOW() - INTERVAL 2 MINUTE),
  (6,  5, 'commented',      NULL,          'Reviewed migration plan and left notes', NOW() - INTERVAL 18 MINUTE),
  (3,  7, 'assignee_added', NULL,          'Mike Ross',   NOW() - INTERVAL 1 HOUR),
  (5,  6, 'status_changed', 'Backlog',     'In Progress', NOW() - INTERVAL 3 HOUR),
  (17, 2, 'created',        NULL,          'Write Q3 progress report', NOW() - INTERVAL 5 HOUR);
