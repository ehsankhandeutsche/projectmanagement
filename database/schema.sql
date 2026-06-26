-- ============================================================
--  ProjectHub — Project Management System
--  MySQL Database Schema  |  Version 1.0  |  June 2026
--  Covers all 13 modules defined in the PRD
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';

-- ============================================================
-- MODULE 1 — AUTHENTICATION & USER MANAGEMENT
-- ============================================================

CREATE TABLE organizations (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)        NOT NULL,
    slug            VARCHAR(100)        NOT NULL UNIQUE,       -- subdomain / URL-safe identifier
    logo_url        VARCHAR(500),
    primary_color   VARCHAR(7),                                -- hex e.g. #3B82F6
    custom_domain   VARCHAR(255),
    plan_id         BIGINT UNSIGNED,                           -- FK → subscription_plans (added later)
    owner_id        BIGINT UNSIGNED,                           -- FK → users (added later)
    is_active       TINYINT(1)          NOT NULL DEFAULT 1,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id     BIGINT UNSIGNED             NOT NULL,
    email               VARCHAR(255)                NOT NULL,
    password_hash       VARCHAR(255),                          -- NULL for OAuth-only accounts
    first_name          VARCHAR(100)                NOT NULL,
    last_name           VARCHAR(100)                NOT NULL,
    avatar_url          VARCHAR(500),
    bio                 TEXT,
    phone               VARCHAR(30),
    timezone            VARCHAR(60)                 NOT NULL DEFAULT 'UTC',
    language            VARCHAR(10)                 NOT NULL DEFAULT 'en',
    job_title           VARCHAR(150),
    department          VARCHAR(150),
    role                ENUM('super_admin','org_admin','project_manager','team_member','guest')
                                                    NOT NULL DEFAULT 'team_member',
    is_active           TINYINT(1)                  NOT NULL DEFAULT 1,
    email_verified_at   DATETIME,
    last_login_at       DATETIME,
    password_changed_at DATETIME,
    failed_login_count  TINYINT UNSIGNED            NOT NULL DEFAULT 0,
    locked_until        DATETIME,
    created_at          DATETIME                    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME                    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_email_org (email, organization_id),
    INDEX idx_users_org     (organization_id),
    INDEX idx_users_role    (role),
    CONSTRAINT fk_users_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

-- Back-fill deferred FK on organizations
ALTER TABLE organizations
    ADD CONSTRAINT fk_org_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE user_social_accounts (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL,
    provider        ENUM('google','microsoft','github','linkedin') NOT NULL,
    provider_uid    VARCHAR(255)        NOT NULL,
    access_token    TEXT,
    refresh_token   TEXT,
    token_expires_at DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_provider_uid (provider, provider_uid),
    INDEX idx_social_user (user_id),
    CONSTRAINT fk_social_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE two_factor_auth (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL UNIQUE,
    method          ENUM('totp','sms')  NOT NULL DEFAULT 'totp',
    secret          VARCHAR(255)        NOT NULL,
    is_enabled      TINYINT(1)          NOT NULL DEFAULT 0,
    backup_codes    JSON,                                      -- hashed backup codes array
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_2fa_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE magic_link_tokens (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT UNSIGNED     NOT NULL,
    token       VARCHAR(255)        NOT NULL UNIQUE,
    expires_at  DATETIME            NOT NULL,
    used_at     DATETIME,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_magic_token (token),
    CONSTRAINT fk_magic_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_sessions (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL,
    session_token   VARCHAR(255)        NOT NULL UNIQUE,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    expires_at      DATETIME            NOT NULL,
    last_active_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_session_user  (user_id),
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE password_reset_tokens (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT UNSIGNED     NOT NULL,
    token       VARCHAR(255)        NOT NULL UNIQUE,
    expires_at  DATETIME            NOT NULL,
    used_at     DATETIME,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pwreset_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_invitations (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id     BIGINT UNSIGNED     NOT NULL,
    invited_by_user_id  BIGINT UNSIGNED     NOT NULL,
    email               VARCHAR(255)        NOT NULL,
    role                ENUM('org_admin','project_manager','team_member','guest')
                                            NOT NULL DEFAULT 'team_member',
    token               VARCHAR(255)        NOT NULL UNIQUE,
    accepted_at         DATETIME,
    expires_at          DATETIME            NOT NULL,
    created_at          DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_invite_org    (organization_id),
    CONSTRAINT fk_invite_org  FOREIGN KEY (organization_id)    REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_invite_by   FOREIGN KEY (invited_by_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_skills (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL,
    skill_name      VARCHAR(100)        NOT NULL,
    proficiency     ENUM('beginner','intermediate','advanced','expert') NOT NULL DEFAULT 'intermediate',
    INDEX idx_skills_user (user_id),
    CONSTRAINT fk_skill_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 3 — PROJECT MANAGEMENT  (before tasks, which depend on it)
-- ============================================================

CREATE TABLE projects (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id     BIGINT UNSIGNED         NOT NULL,
    name                VARCHAR(255)            NOT NULL,
    description         TEXT,
    methodology         ENUM('agile_scrum','agile_kanban','waterfall','hybrid')
                                                NOT NULL DEFAULT 'agile_scrum',
    status              ENUM('draft','active','on_hold','completed','archived')
                                                NOT NULL DEFAULT 'draft',
    priority            ENUM('critical','high','medium','low') NOT NULL DEFAULT 'medium',
    start_date          DATE,
    end_date            DATE,
    budget              DECIMAL(15,2),
    budget_spent        DECIMAL(15,2)           NOT NULL DEFAULT 0.00,
    category            VARCHAR(100),
    color               VARCHAR(7),
    icon                VARCHAR(50),
    owner_id            BIGINT UNSIGNED,
    template_id         BIGINT UNSIGNED,                       -- FK → project_templates
    is_archived         TINYINT(1)              NOT NULL DEFAULT 0,
    archived_at         DATETIME,
    created_by          BIGINT UNSIGNED         NOT NULL,
    created_at          DATETIME                NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME                NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_proj_org      (organization_id),
    INDEX idx_proj_status   (status),
    INDEX idx_proj_owner    (owner_id),
    CONSTRAINT fk_proj_org      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_proj_owner    FOREIGN KEY (owner_id)        REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_proj_creator  FOREIGN KEY (created_by)      REFERENCES users(id)
);

CREATE TABLE project_tags (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    tag         VARCHAR(80)         NOT NULL,
    INDEX idx_ptag_proj (project_id),
    CONSTRAINT fk_ptag_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE project_members (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    role        ENUM('project_manager','team_member','guest') NOT NULL DEFAULT 'team_member',
    allocation_pct TINYINT UNSIGNED NOT NULL DEFAULT 100,      -- % of working hours allocated
    joined_at   DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_proj_member (project_id, user_id),
    CONSTRAINT fk_pm_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_pm_user FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
);

CREATE TABLE project_templates (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED,                           -- NULL = system-wide template
    name            VARCHAR(255)        NOT NULL,
    description     TEXT,
    methodology     ENUM('agile_scrum','agile_kanban','waterfall','hybrid') NOT NULL DEFAULT 'agile_scrum',
    is_public       TINYINT(1)          NOT NULL DEFAULT 0,
    created_by      BIGINT UNSIGNED,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tmpl_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

ALTER TABLE projects
    ADD CONSTRAINT fk_proj_template FOREIGN KEY (template_id) REFERENCES project_templates(id) ON DELETE SET NULL;

CREATE TABLE project_phases (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    description TEXT,
    start_date  DATE,
    end_date    DATE,
    status      ENUM('pending','active','completed') NOT NULL DEFAULT 'pending',
    sort_order  SMALLINT UNSIGNED   NOT NULL DEFAULT 0,
    budget      DECIMAL(15,2),
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_phase_proj (project_id),
    CONSTRAINT fk_phase_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE milestones (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id      BIGINT UNSIGNED     NOT NULL,
    phase_id        BIGINT UNSIGNED,
    name            VARCHAR(255)        NOT NULL,
    description     TEXT,
    due_date        DATE                NOT NULL,
    status          ENUM('pending','achieved','missed') NOT NULL DEFAULT 'pending',
    achieved_at     DATETIME,
    created_by      BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ms_proj (project_id),
    CONSTRAINT fk_ms_proj   FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_ms_phase  FOREIGN KEY (phase_id)   REFERENCES project_phases(id) ON DELETE SET NULL,
    CONSTRAINT fk_ms_by     FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE project_baselines (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id      BIGINT UNSIGNED     NOT NULL,
    name            VARCHAR(255)        NOT NULL,
    snapshot_data   JSON                NOT NULL,              -- JSON dump of project state
    created_by      BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_baseline_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_baseline_by   FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE project_dependencies (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    predecessor_id      BIGINT UNSIGNED     NOT NULL,          -- depends on this project
    successor_id        BIGINT UNSIGNED     NOT NULL,          -- this project depends on predecessor
    dependency_type     ENUM('finish_to_start','start_to_start','finish_to_finish','start_to_finish')
                                            NOT NULL DEFAULT 'finish_to_start',
    lag_days            SMALLINT            NOT NULL DEFAULT 0,
    UNIQUE KEY uq_proj_dep (predecessor_id, successor_id),
    CONSTRAINT fk_dep_pred FOREIGN KEY (predecessor_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_dep_succ FOREIGN KEY (successor_id)   REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE custom_fields (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    entity_type     ENUM('project','task') NOT NULL,
    field_name      VARCHAR(100)        NOT NULL,
    field_type      ENUM('text','number','date','boolean','dropdown','multi_select') NOT NULL,
    options         JSON,                                      -- dropdown/multi_select choices
    is_required     TINYINT(1)          NOT NULL DEFAULT 0,
    sort_order      SMALLINT UNSIGNED   NOT NULL DEFAULT 0,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cf_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 4 — TASK MANAGEMENT
-- ============================================================

CREATE TABLE task_statuses (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id      BIGINT UNSIGNED     NOT NULL,
    name            VARCHAR(80)         NOT NULL,
    color           VARCHAR(7)          NOT NULL DEFAULT '#64748B',
    category        ENUM('todo','in_progress','review','done') NOT NULL DEFAULT 'todo',
    sort_order      SMALLINT UNSIGNED   NOT NULL DEFAULT 0,
    wip_limit       SMALLINT UNSIGNED,                         -- Kanban WIP limit (NULL = unlimited)
    UNIQUE KEY uq_status_proj (project_id, name),
    CONSTRAINT fk_status_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE tasks (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id          BIGINT UNSIGNED         NOT NULL,
    phase_id            BIGINT UNSIGNED,
    sprint_id           BIGINT UNSIGNED,                       -- FK → sprints (added later)
    parent_task_id      BIGINT UNSIGNED,                       -- sub-task
    task_status_id      BIGINT UNSIGNED         NOT NULL,
    title               VARCHAR(500)            NOT NULL,
    description         LONGTEXT,
    type                ENUM('task','bug','story','epic','feature') NOT NULL DEFAULT 'task',
    priority            ENUM('critical','high','medium','low') NOT NULL DEFAULT 'medium',
    progress_pct        TINYINT UNSIGNED        NOT NULL DEFAULT 0,
    start_date          DATE,
    due_date            DATE,
    estimated_hours     DECIMAL(6,2),
    logged_hours        DECIMAL(8,2)            NOT NULL DEFAULT 0.00,
    is_billable         TINYINT(1)              NOT NULL DEFAULT 1,
    is_archived         TINYINT(1)              NOT NULL DEFAULT 0,
    is_recurring        TINYINT(1)              NOT NULL DEFAULT 0,
    recurrence_rule     VARCHAR(255),                          -- iCal RRULE string
    sort_order          INT UNSIGNED            NOT NULL DEFAULT 0,
    created_by          BIGINT UNSIGNED         NOT NULL,
    created_at          DATETIME                NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME                NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_task_proj         (project_id),
    INDEX idx_task_status       (task_status_id),
    INDEX idx_task_parent       (parent_task_id),
    INDEX idx_task_due          (due_date),
    CONSTRAINT fk_task_proj     FOREIGN KEY (project_id)     REFERENCES projects(id)     ON DELETE CASCADE,
    CONSTRAINT fk_task_phase    FOREIGN KEY (phase_id)       REFERENCES project_phases(id) ON DELETE SET NULL,
    CONSTRAINT fk_task_parent   FOREIGN KEY (parent_task_id) REFERENCES tasks(id)         ON DELETE CASCADE,
    CONSTRAINT fk_task_status   FOREIGN KEY (task_status_id) REFERENCES task_statuses(id),
    CONSTRAINT fk_task_creator  FOREIGN KEY (created_by)     REFERENCES users(id)
);

CREATE TABLE task_assignees (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id     BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    assigned_at DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assigned_by BIGINT UNSIGNED     NOT NULL,
    UNIQUE KEY uq_task_assignee (task_id, user_id),
    CONSTRAINT fk_ta_task FOREIGN KEY (task_id)     REFERENCES tasks(id) ON DELETE CASCADE,
    CONSTRAINT fk_ta_user FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ta_by   FOREIGN KEY (assigned_by) REFERENCES users(id)
);

CREATE TABLE task_labels (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    name        VARCHAR(80)         NOT NULL,
    color       VARCHAR(7)          NOT NULL DEFAULT '#64748B',
    UNIQUE KEY uq_label_proj (project_id, name),
    CONSTRAINT fk_label_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE task_label_map (
    task_id     BIGINT UNSIGNED     NOT NULL,
    label_id    BIGINT UNSIGNED     NOT NULL,
    PRIMARY KEY (task_id, label_id),
    CONSTRAINT fk_tlm_task  FOREIGN KEY (task_id)  REFERENCES tasks(id)       ON DELETE CASCADE,
    CONSTRAINT fk_tlm_label FOREIGN KEY (label_id) REFERENCES task_labels(id) ON DELETE CASCADE
);

CREATE TABLE task_dependencies (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    predecessor_id  BIGINT UNSIGNED     NOT NULL,
    successor_id    BIGINT UNSIGNED     NOT NULL,
    dependency_type ENUM('finish_to_start','start_to_start','finish_to_finish','start_to_finish')
                                        NOT NULL DEFAULT 'finish_to_start',
    lag_hours       SMALLINT            NOT NULL DEFAULT 0,
    UNIQUE KEY uq_task_dep (predecessor_id, successor_id),
    CONSTRAINT fk_tdep_pred FOREIGN KEY (predecessor_id) REFERENCES tasks(id) ON DELETE CASCADE,
    CONSTRAINT fk_tdep_succ FOREIGN KEY (successor_id)   REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE TABLE checklists (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id     BIGINT UNSIGNED     NOT NULL,
    title       VARCHAR(255)        NOT NULL DEFAULT 'Checklist',
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chk_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE TABLE checklist_items (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    checklist_id    BIGINT UNSIGNED     NOT NULL,
    text            VARCHAR(500)        NOT NULL,
    is_checked      TINYINT(1)          NOT NULL DEFAULT 0,
    checked_by      BIGINT UNSIGNED,
    checked_at      DATETIME,
    sort_order      SMALLINT UNSIGNED   NOT NULL DEFAULT 0,
    CONSTRAINT fk_ci_list FOREIGN KEY (checklist_id) REFERENCES checklists(id) ON DELETE CASCADE,
    CONSTRAINT fk_ci_by   FOREIGN KEY (checked_by)   REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE task_custom_field_values (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id         BIGINT UNSIGNED     NOT NULL,
    custom_field_id BIGINT UNSIGNED     NOT NULL,
    value_text      TEXT,
    value_number    DECIMAL(15,4),
    value_date      DATE,
    value_boolean   TINYINT(1),
    value_json      JSON,                                      -- multi_select / dropdown arrays
    UNIQUE KEY uq_tcfv (task_id, custom_field_id),
    CONSTRAINT fk_tcfv_task FOREIGN KEY (task_id)         REFERENCES tasks(id)         ON DELETE CASCADE,
    CONSTRAINT fk_tcfv_cf   FOREIGN KEY (custom_field_id) REFERENCES custom_fields(id) ON DELETE CASCADE
);

CREATE TABLE task_activity (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id         BIGINT UNSIGNED     NOT NULL,
    user_id         BIGINT UNSIGNED,
    action          VARCHAR(80)         NOT NULL,              -- e.g. 'status_changed', 'assignee_added'
    old_value       TEXT,
    new_value       TEXT,
    metadata        JSON,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ta_task (task_id),
    INDEX idx_ta_user (user_id),
    CONSTRAINT fk_ta2_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    CONSTRAINT fk_ta2_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- MODULE 3 (AGILE) — SPRINTS
-- ============================================================

CREATE TABLE sprints (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    name        VARCHAR(150)        NOT NULL,
    goal        TEXT,
    status      ENUM('planned','active','completed') NOT NULL DEFAULT 'planned',
    start_date  DATE                NOT NULL,
    end_date    DATE                NOT NULL,
    velocity    DECIMAL(8,2),                                  -- story points completed
    created_by  BIGINT UNSIGNED     NOT NULL,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    INDEX idx_sprint_proj (project_id),
    CONSTRAINT fk_sprint_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_sprint_by   FOREIGN KEY (created_by) REFERENCES users(id)
);

ALTER TABLE tasks ADD CONSTRAINT fk_task_sprint FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE SET NULL;

-- ============================================================
-- MODULE 5 — TEAM & RESOURCE MANAGEMENT
-- ============================================================

CREATE TABLE teams (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    name            VARCHAR(150)        NOT NULL,
    description     TEXT,
    lead_user_id    BIGINT UNSIGNED,
    color           VARCHAR(7),
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_team_org (organization_id),
    CONSTRAINT fk_team_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_team_lead FOREIGN KEY (lead_user_id)    REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE team_members (
    team_id     BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    joined_at   DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (team_id, user_id),
    CONSTRAINT fk_tm_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    CONSTRAINT fk_tm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_availability (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL,
    date            DATE                NOT NULL,
    type            ENUM('leave','holiday','unavailable','partial') NOT NULL,
    available_hours DECIMAL(4,2)        NOT NULL DEFAULT 0.00,
    note            VARCHAR(255),
    INDEX idx_avail_user (user_id),
    INDEX idx_avail_date (date),
    CONSTRAINT fk_avail_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE working_hours (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    user_id         BIGINT UNSIGNED,                           -- NULL = org default
    day_of_week     TINYINT UNSIGNED    NOT NULL,              -- 0=Sun..6=Sat
    start_time      TIME                NOT NULL DEFAULT '09:00:00',
    end_time        TIME                NOT NULL DEFAULT '18:00:00',
    is_working_day  TINYINT(1)          NOT NULL DEFAULT 1,
    UNIQUE KEY uq_wh (organization_id, user_id, day_of_week),
    CONSTRAINT fk_wh_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_wh_user FOREIGN KEY (user_id)         REFERENCES users(id)         ON DELETE CASCADE
);

-- ============================================================
-- MODULE 6 — TIME TRACKING
-- ============================================================

CREATE TABLE time_entries (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id         BIGINT UNSIGNED     NOT NULL,
    project_id      BIGINT UNSIGNED     NOT NULL,
    user_id         BIGINT UNSIGNED     NOT NULL,
    logged_date     DATE                NOT NULL,
    hours           DECIMAL(6,2)        NOT NULL,
    description     VARCHAR(500),
    is_billable     TINYINT(1)          NOT NULL DEFAULT 1,
    is_overtime     TINYINT(1)          NOT NULL DEFAULT 0,
    timer_started_at DATETIME,                                 -- populated for timer-based entries
    status          ENUM('draft','submitted','approved','rejected') NOT NULL DEFAULT 'draft',
    approved_by     BIGINT UNSIGNED,
    approved_at     DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_te_task    (task_id),
    INDEX idx_te_project (project_id),
    INDEX idx_te_user    (user_id),
    INDEX idx_te_date    (logged_date),
    CONSTRAINT fk_te_task     FOREIGN KEY (task_id)     REFERENCES tasks(id)    ON DELETE CASCADE,
    CONSTRAINT fk_te_project  FOREIGN KEY (project_id)  REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_te_user     FOREIGN KEY (user_id)     REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_te_approver FOREIGN KEY (approved_by) REFERENCES users(id)    ON DELETE SET NULL
);

-- ============================================================
-- MODULE 7 — COMMUNICATION & COLLABORATION
-- ============================================================

CREATE TABLE channels (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    project_id      BIGINT UNSIGNED,                           -- NULL = org-level DM/group
    name            VARCHAR(150)        NOT NULL,
    type            ENUM('direct','group','project','announcement') NOT NULL DEFAULT 'group',
    description     VARCHAR(500),
    is_private      TINYINT(1)          NOT NULL DEFAULT 0,
    created_by      BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chan_org  (organization_id),
    INDEX idx_chan_proj (project_id),
    CONSTRAINT fk_chan_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_chan_proj FOREIGN KEY (project_id)      REFERENCES projects(id)      ON DELETE CASCADE,
    CONSTRAINT fk_chan_by   FOREIGN KEY (created_by)      REFERENCES users(id)
);

CREATE TABLE channel_members (
    channel_id  BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    joined_at   DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (channel_id, user_id),
    CONSTRAINT fk_cm_chan FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE,
    CONSTRAINT fk_cm_user FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
);

CREATE TABLE messages (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    channel_id      BIGINT UNSIGNED     NOT NULL,
    user_id         BIGINT UNSIGNED     NOT NULL,
    parent_id       BIGINT UNSIGNED,                           -- threaded reply
    body            LONGTEXT            NOT NULL,
    is_announcement TINYINT(1)          NOT NULL DEFAULT 0,
    is_pinned       TINYINT(1)          NOT NULL DEFAULT 0,
    is_deleted      TINYINT(1)          NOT NULL DEFAULT 0,
    edited_at       DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_msg_channel (channel_id),
    INDEX idx_msg_parent  (parent_id),
    CONSTRAINT fk_msg_chan   FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_user   FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_msg_parent FOREIGN KEY (parent_id)  REFERENCES messages(id) ON DELETE CASCADE
);

CREATE TABLE message_reactions (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    message_id  BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    emoji       VARCHAR(20)         NOT NULL,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_reaction (message_id, user_id, emoji),
    CONSTRAINT fk_react_msg  FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
    CONSTRAINT fk_react_user FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
);

CREATE TABLE task_comments (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id     BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    parent_id   BIGINT UNSIGNED,                               -- threaded replies
    body        LONGTEXT            NOT NULL,
    is_deleted  TINYINT(1)          NOT NULL DEFAULT 0,
    edited_at   DATETIME,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tc_task   (task_id),
    INDEX idx_tc_parent (parent_id),
    CONSTRAINT fk_tc_task   FOREIGN KEY (task_id)   REFERENCES tasks(id)         ON DELETE CASCADE,
    CONSTRAINT fk_tc_user   FOREIGN KEY (user_id)   REFERENCES users(id)         ON DELETE CASCADE,
    CONSTRAINT fk_tc_parent FOREIGN KEY (parent_id) REFERENCES task_comments(id) ON DELETE CASCADE
);

CREATE TABLE collaborative_notes (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    title       VARCHAR(255)        NOT NULL,
    content     LONGTEXT,
    created_by  BIGINT UNSIGNED     NOT NULL,
    updated_by  BIGINT UNSIGNED,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_note_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_note_by   FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE mentions (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    source_type     ENUM('message','task_comment','task_description','note') NOT NULL,
    source_id       BIGINT UNSIGNED     NOT NULL,
    mentioned_user_id BIGINT UNSIGNED   NOT NULL,
    mentioned_by    BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_mention_user (mentioned_user_id),
    CONSTRAINT fk_mention_by   FOREIGN KEY (mentioned_by)      REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_mention_user FOREIGN KEY (mentioned_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 8 — FILE & DOCUMENT MANAGEMENT
-- ============================================================

CREATE TABLE file_folders (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id  BIGINT UNSIGNED     NOT NULL,
    parent_id   BIGINT UNSIGNED,
    name        VARCHAR(255)        NOT NULL,
    created_by  BIGINT UNSIGNED     NOT NULL,
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ff_proj (project_id),
    CONSTRAINT fk_ff_proj   FOREIGN KEY (project_id) REFERENCES projects(id)     ON DELETE CASCADE,
    CONSTRAINT fk_ff_parent FOREIGN KEY (parent_id)  REFERENCES file_folders(id) ON DELETE CASCADE,
    CONSTRAINT fk_ff_by     FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE files (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    project_id      BIGINT UNSIGNED,
    task_id         BIGINT UNSIGNED,
    folder_id       BIGINT UNSIGNED,
    name            VARCHAR(255)        NOT NULL,
    original_name   VARCHAR(255)        NOT NULL,
    mime_type       VARCHAR(100)        NOT NULL,
    size_bytes      BIGINT UNSIGNED     NOT NULL,
    storage_path    VARCHAR(1000)       NOT NULL,              -- S3/R2 object key
    storage_provider ENUM('s3','r2','gdrive','onedrive','dropbox') NOT NULL DEFAULT 's3',
    external_url    VARCHAR(1000),                             -- for cloud-linked files
    description     TEXT,
    version         SMALLINT UNSIGNED   NOT NULL DEFAULT 1,
    parent_file_id  BIGINT UNSIGNED,                          -- previous version
    uploaded_by     BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_file_proj   (project_id),
    INDEX idx_file_task   (task_id),
    INDEX idx_file_folder (folder_id),
    CONSTRAINT fk_file_org    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_file_proj   FOREIGN KEY (project_id)      REFERENCES projects(id)      ON DELETE SET NULL,
    CONSTRAINT fk_file_task   FOREIGN KEY (task_id)         REFERENCES tasks(id)         ON DELETE SET NULL,
    CONSTRAINT fk_file_folder FOREIGN KEY (folder_id)       REFERENCES file_folders(id)  ON DELETE SET NULL,
    CONSTRAINT fk_file_ver    FOREIGN KEY (parent_file_id)  REFERENCES files(id)         ON DELETE SET NULL,
    CONSTRAINT fk_file_by     FOREIGN KEY (uploaded_by)     REFERENCES users(id)
);

CREATE TABLE file_tags (
    file_id     BIGINT UNSIGNED     NOT NULL,
    tag         VARCHAR(80)         NOT NULL,
    PRIMARY KEY (file_id, tag),
    CONSTRAINT fk_ftag_file FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
);

CREATE TABLE file_permissions (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    file_id     BIGINT UNSIGNED     NOT NULL,
    team_id     BIGINT UNSIGNED,
    user_id     BIGINT UNSIGNED,
    permission  SET('view','download','edit') NOT NULL DEFAULT 'view',
    CONSTRAINT fk_fp_file FOREIGN KEY (file_id)  REFERENCES files(id)  ON DELETE CASCADE,
    CONSTRAINT fk_fp_team FOREIGN KEY (team_id)  REFERENCES teams(id)  ON DELETE CASCADE,
    CONSTRAINT fk_fp_user FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
);

CREATE TABLE file_annotations (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    file_id     BIGINT UNSIGNED     NOT NULL,
    user_id     BIGINT UNSIGNED     NOT NULL,
    body        TEXT                NOT NULL,
    position    JSON,                                          -- {page, x, y, w, h}
    created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ann_file FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
    CONSTRAINT fk_ann_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 9 — REPORTING & INSIGHTS
-- ============================================================

CREATE TABLE saved_reports (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    name            VARCHAR(255)        NOT NULL,
    description     TEXT,
    report_type     ENUM('project_progress','team_performance','time_cost','burn_down',
                         'burn_up','cumulative_flow','risk_register','custom') NOT NULL,
    config          JSON                NOT NULL,              -- filters, grouping, columns
    is_scheduled    TINYINT(1)          NOT NULL DEFAULT 0,
    schedule_cron   VARCHAR(100),                             -- e.g. '0 8 * * 1' = Mon 8am
    schedule_emails JSON,                                      -- array of email addresses
    created_by      BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sr_org (organization_id),
    CONSTRAINT fk_sr_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_sr_by  FOREIGN KEY (created_by)      REFERENCES users(id)
);

CREATE TABLE report_snapshots (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id       BIGINT UNSIGNED     NOT NULL,
    snapshot_data   JSON                NOT NULL,
    generated_at    DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_rs_report (report_id),
    CONSTRAINT fk_rs_report FOREIGN KEY (report_id) REFERENCES saved_reports(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 10 — NOTIFICATIONS & ALERTS
-- ============================================================

CREATE TABLE notification_preferences (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL UNIQUE,
    in_app          TINYINT(1)          NOT NULL DEFAULT 1,
    email           TINYINT(1)          NOT NULL DEFAULT 1,
    push            TINYINT(1)          NOT NULL DEFAULT 1,
    email_digest    ENUM('instant','daily','weekly','none') NOT NULL DEFAULT 'instant',
    muted_until     DATETIME,
    event_prefs     JSON,                                      -- per-event-type overrides
    CONSTRAINT fk_np_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE notifications (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED     NOT NULL,
    type            VARCHAR(80)         NOT NULL,              -- 'task_assigned', 'mentioned', etc.
    title           VARCHAR(255)        NOT NULL,
    body            TEXT,
    entity_type     VARCHAR(50),
    entity_id       BIGINT UNSIGNED,
    is_read         TINYINT(1)          NOT NULL DEFAULT 0,
    read_at         DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_user    (user_id),
    INDEX idx_notif_read    (user_id, is_read),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 11 — INTEGRATIONS & API
-- ============================================================

CREATE TABLE integrations (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    provider        VARCHAR(60)         NOT NULL,              -- 'slack','github','zoom', etc.
    config          JSON,                                      -- provider-specific config (encrypted)
    access_token    TEXT,
    refresh_token   TEXT,
    token_expires_at DATETIME,
    is_enabled      TINYINT(1)          NOT NULL DEFAULT 1,
    connected_by    BIGINT UNSIGNED     NOT NULL,
    connected_at    DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_synced_at  DATETIME,
    UNIQUE KEY uq_integration (organization_id, provider),
    CONSTRAINT fk_intg_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_intg_by  FOREIGN KEY (connected_by)    REFERENCES users(id)
);

CREATE TABLE api_keys (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    user_id         BIGINT UNSIGNED     NOT NULL,
    name            VARCHAR(150)        NOT NULL,
    key_prefix      VARCHAR(8)          NOT NULL,              -- first 8 chars shown in UI
    key_hash        VARCHAR(255)        NOT NULL UNIQUE,       -- SHA-256 of full key
    scopes          JSON,                                      -- ['projects:read','tasks:write']
    last_used_at    DATETIME,
    expires_at      DATETIME,
    is_active       TINYINT(1)          NOT NULL DEFAULT 1,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ak_org  (organization_id),
    CONSTRAINT fk_ak_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_ak_user FOREIGN KEY (user_id)         REFERENCES users(id)         ON DELETE CASCADE
);

CREATE TABLE webhooks (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    project_id      BIGINT UNSIGNED,                           -- NULL = org-level
    url             VARCHAR(1000)       NOT NULL,
    secret          VARCHAR(255),
    events          JSON                NOT NULL,              -- ['task.created','task.completed']
    is_active       TINYINT(1)          NOT NULL DEFAULT 1,
    last_triggered_at DATETIME,
    failure_count   SMALLINT UNSIGNED   NOT NULL DEFAULT 0,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wh2_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_wh2_proj FOREIGN KEY (project_id)      REFERENCES projects(id)      ON DELETE CASCADE
);

CREATE TABLE webhook_logs (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    webhook_id      BIGINT UNSIGNED     NOT NULL,
    event           VARCHAR(80)         NOT NULL,
    payload         JSON                NOT NULL,
    response_status SMALLINT UNSIGNED,
    response_body   TEXT,
    delivered_at    DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_wl_webhook (webhook_id),
    CONSTRAINT fk_wl_wh FOREIGN KEY (webhook_id) REFERENCES webhooks(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 12 — BILLING & SUBSCRIPTION
-- ============================================================

CREATE TABLE subscription_plans (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name            ENUM('free','starter','professional','enterprise') NOT NULL UNIQUE,
    price_monthly   DECIMAL(10,2)       NOT NULL,
    price_yearly    DECIMAL(10,2)       NOT NULL,
    max_users       INT UNSIGNED,                              -- NULL = unlimited
    max_projects    INT UNSIGNED,
    max_storage_gb  INT UNSIGNED,
    max_api_calls_day INT UNSIGNED,
    features        JSON,                                      -- feature flags
    is_active       TINYINT(1)          NOT NULL DEFAULT 1,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE organizations ADD CONSTRAINT fk_org_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans(id);

CREATE TABLE subscriptions (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id     BIGINT UNSIGNED     NOT NULL UNIQUE,
    plan_id             BIGINT UNSIGNED     NOT NULL,
    status              ENUM('trialing','active','past_due','cancelled','expired')
                                            NOT NULL DEFAULT 'trialing',
    billing_cycle       ENUM('monthly','yearly') NOT NULL DEFAULT 'monthly',
    trial_ends_at       DATETIME,
    current_period_start DATE              NOT NULL,
    current_period_end   DATE              NOT NULL,
    cancelled_at        DATETIME,
    stripe_subscription_id VARCHAR(255),
    stripe_customer_id  VARCHAR(255),
    created_at          DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sub_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_sub_plan FOREIGN KEY (plan_id)         REFERENCES subscription_plans(id)
);

CREATE TABLE invoices (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    stripe_invoice_id VARCHAR(255)       UNIQUE,
    amount          DECIMAL(10,2)       NOT NULL,
    tax_amount      DECIMAL(10,2)       NOT NULL DEFAULT 0.00,
    currency        CHAR(3)             NOT NULL DEFAULT 'USD',
    status          ENUM('draft','open','paid','void','uncollectible') NOT NULL DEFAULT 'open',
    due_date        DATE,
    paid_at         DATETIME,
    pdf_url         VARCHAR(500),
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_inv_org (organization_id),
    CONSTRAINT fk_inv_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE TABLE payments (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    invoice_id      BIGINT UNSIGNED     NOT NULL,
    stripe_payment_intent_id VARCHAR(255) UNIQUE,
    amount          DECIMAL(10,2)       NOT NULL,
    currency        CHAR(3)             NOT NULL DEFAULT 'USD',
    method          ENUM('card','ach','paypal') NOT NULL DEFAULT 'card',
    status          ENUM('pending','succeeded','failed','refunded') NOT NULL DEFAULT 'pending',
    refund_amount   DECIMAL(10,2),
    refunded_at     DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pay_inv FOREIGN KEY (invoice_id) REFERENCES invoices(id)
);

-- ============================================================
-- MODULE 13 — SETTINGS & ADMINISTRATION
-- ============================================================

CREATE TABLE audit_logs (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED,
    user_id         BIGINT UNSIGNED,
    action          VARCHAR(150)        NOT NULL,              -- 'user.created', 'project.deleted', etc.
    entity_type     VARCHAR(60),
    entity_id       BIGINT UNSIGNED,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    old_values      JSON,
    new_values      JSON,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_al_org    (organization_id),
    INDEX idx_al_user   (user_id),
    INDEX idx_al_entity (entity_type, entity_id),
    INDEX idx_al_action (action),
    CONSTRAINT fk_al_org  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
    CONSTRAINT fk_al_user FOREIGN KEY (user_id)         REFERENCES users(id)         ON DELETE SET NULL
);

CREATE TABLE ip_allowlist (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    cidr            VARCHAR(45)         NOT NULL,              -- e.g. 203.0.113.0/24
    label           VARCHAR(100),
    created_by      BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ipal_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_ipal_by  FOREIGN KEY (created_by)      REFERENCES users(id)
);

CREATE TABLE data_retention_policies (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL UNIQUE,
    archived_project_months INT UNSIGNED NOT NULL DEFAULT 24,
    time_entry_months       INT UNSIGNED NOT NULL DEFAULT 36,
    audit_log_months        INT UNSIGNED NOT NULL DEFAULT 12,
    file_months             INT UNSIGNED NOT NULL DEFAULT 24,
    auto_purge              TINYINT(1)   NOT NULL DEFAULT 0,
    updated_at              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_drp_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE TABLE gdpr_requests (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT UNSIGNED     NOT NULL,
    user_id         BIGINT UNSIGNED,
    type            ENUM('access','erasure','portability','restriction') NOT NULL,
    status          ENUM('pending','in_progress','completed','rejected') NOT NULL DEFAULT 'pending',
    requested_by    VARCHAR(255)        NOT NULL,              -- email (user may be deleted)
    notes           TEXT,
    completed_at    DATETIME,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gdpr_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

-- ============================================================
-- MODULE 2 — DASHBOARD (risk tracking)
-- ============================================================

CREATE TABLE risks (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id      BIGINT UNSIGNED     NOT NULL,
    title           VARCHAR(255)        NOT NULL,
    description     TEXT,
    severity        ENUM('critical','high','medium','low') NOT NULL DEFAULT 'medium',
    probability     ENUM('very_high','high','medium','low','very_low') NOT NULL DEFAULT 'medium',
    status          ENUM('open','mitigated','closed','accepted') NOT NULL DEFAULT 'open',
    mitigation_plan TEXT,
    owner_id        BIGINT UNSIGNED,
    identified_at   DATE                NOT NULL DEFAULT (CURRENT_DATE),
    due_date        DATE,
    closed_at       DATETIME,
    created_by      BIGINT UNSIGNED     NOT NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_risk_proj (project_id),
    CONSTRAINT fk_risk_proj  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_risk_owner FOREIGN KEY (owner_id)   REFERENCES users(id)    ON DELETE SET NULL,
    CONSTRAINT fk_risk_by    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO subscription_plans
    (name, price_monthly, price_yearly, max_users, max_projects, max_storage_gb, max_api_calls_day, features)
VALUES
    ('free',         0.00,    0.00,      5,   3,    1,   500,   JSON_OBJECT('time_tracking',false,'advanced_reports',false,'sso',false,'api',false)),
    ('starter',     12.00,  115.00,     25,  20,   10,  5000,  JSON_OBJECT('time_tracking',true, 'advanced_reports',false,'sso',false,'api',false)),
    ('professional',25.00,  240.00,    100, 100,  100, 50000,  JSON_OBJECT('time_tracking',true, 'advanced_reports',true, 'sso',false,'api',true)),
    ('enterprise',   0.00,    0.00, NULL, NULL, NULL,  NULL,   JSON_OBJECT('time_tracking',true, 'advanced_reports',true, 'sso',true, 'api',true));

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- END OF SCHEMA
-- Tables: 57  |  Modules covered: 13/13
-- ============================================================
