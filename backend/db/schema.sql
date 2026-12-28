PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS work_logs;
DROP TABLE IF EXISTS leave_requests;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS interns;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    user_id              INTEGER PRIMARY KEY,
    email                TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash        TEXT NOT NULL,
    role                 TEXT NOT NULL CHECK (role IN ('admin', 'intern')),
    is_active            INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
    created_at           TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE interns (
    intern_id      INTEGER PRIMARY KEY,
    user_id        INTEGER NOT NULL UNIQUE,
    employee_code  TEXT NOT NULL UNIQUE,
    full_name      TEXT NOT NULL,
    phone          TEXT,
    college        TEXT,
    degree         TEXT,
    department     TEXT NOT NULL,
    mentor_name    TEXT,
    start_date     TEXT NOT NULL CHECK (start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    end_date       TEXT NOT NULL CHECK (end_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_date >= start_date),
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT
);

-- One attendance row per intern per day.
-- Work window is 14:00-19:00. An intern picks any start and end time inside it.
-- marked_by: intern = marked on the same day, intern_late = a missed day marked afterwards
-- (limited to 3 per rolling 30 days), admin = entered by an admin,
-- leave_approval = created automatically when a leave request is approved.
CREATE TABLE attendance (
    attendance_id  INTEGER PRIMARY KEY,
    intern_id      INTEGER NOT NULL,
    work_date      TEXT NOT NULL CHECK (work_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    status         TEXT NOT NULL CHECK (status IN ('present', 'leave', 'absent')),
    check_in       TEXT CHECK (check_in IS NULL OR
                       (check_in GLOB '[0-2][0-9]:[0-5][0-9]' AND check_in >= '14:00' AND check_in <= '19:00')),
    check_out      TEXT CHECK (check_out IS NULL OR
                       (check_out GLOB '[0-2][0-9]:[0-5][0-9]' AND check_out >= '14:00' AND check_out <= '19:00')),
    marked_by      TEXT NOT NULL DEFAULT 'intern'
                   CHECK (marked_by IN ('intern', 'intern_late', 'admin', 'leave_approval')),
    late_reason    TEXT,
    created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (intern_id, work_date),
    CHECK (marked_by <> 'intern_late' OR (late_reason IS NOT NULL AND length(late_reason) >= 5)),
    CHECK (marked_by <> 'intern_late' OR status = 'present'),
    CHECK (status = 'present' OR (check_in IS NULL AND check_out IS NULL)),
    CHECK (status <> 'present' OR (check_in IS NOT NULL AND check_out IS NOT NULL AND check_out > check_in)),
    FOREIGN KEY (intern_id) REFERENCES interns (intern_id) ON DELETE RESTRICT
);

CREATE TABLE leave_requests (
    leave_id     INTEGER PRIMARY KEY,
    intern_id    INTEGER NOT NULL,
    leave_type   TEXT NOT NULL CHECK (leave_type IN ('casual', 'sick', 'other')),
    from_date    TEXT NOT NULL CHECK (from_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    to_date      TEXT NOT NULL CHECK (to_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    reason       TEXT NOT NULL CHECK (length(reason) >= 5),
    status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    admin_note   TEXT,
    decided_by   INTEGER,
    decided_at   TEXT,
    created_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (to_date >= from_date),
    FOREIGN KEY (intern_id)  REFERENCES interns (intern_id) ON DELETE RESTRICT,
    FOREIGN KEY (decided_by) REFERENCES users (user_id)     ON DELETE RESTRICT
);

-- One daily work update per intern per day. hours_worked is computed from the
-- attendance start and end times, so it can never be more than the 5-hour window.
CREATE TABLE work_logs (
    log_id        INTEGER PRIMARY KEY,
    intern_id     INTEGER NOT NULL,
    work_date     TEXT NOT NULL CHECK (work_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    summary       TEXT NOT NULL CHECK (length(summary) >= 10),
    hours_worked  REAL NOT NULL CHECK (hours_worked > 0 AND hours_worked <= 5),
    blockers      TEXT,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TEXT,
    UNIQUE (intern_id, work_date),
    FOREIGN KEY (intern_id) REFERENCES interns (intern_id) ON DELETE RESTRICT
);

CREATE INDEX idx_attendance_date  ON attendance (work_date);
CREATE INDEX idx_attendance_late  ON attendance (intern_id, marked_by, created_at);
CREATE INDEX idx_leave_intern     ON leave_requests (intern_id, status);
CREATE INDEX idx_leave_status     ON leave_requests (status, from_date);
CREATE INDEX idx_work_logs_date   ON work_logs (work_date);