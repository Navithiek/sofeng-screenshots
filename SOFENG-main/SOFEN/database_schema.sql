-- ============================================================
-- ACT LABORATORY MAINTENANCE SYSTEM - DATABASE SCHEMA
-- Asian College of Technology Computer Laboratory
-- ============================================================

-- Users table with Role-Based Access Control
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT CHECK(role IN ('super_admin', 'admin', 'student')) NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    student_id TEXT, -- For scholar students
    is_active INTEGER DEFAULT 1,
    is_approved INTEGER DEFAULT 0, -- For scholar student self-registration
    created_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    last_login_ip TEXT
);

-- Insert default Super Admin (password should be hashed in production)
-- Default: username: superadmin, password: Admin@ACT2026
INSERT INTO users (username, password_hash, role, full_name, email, is_active, is_approved) 
VALUES (
    'superadmin', 
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- 'password' hashed
    'super_admin', 
    'System Super Administrator', 
    'admin@act.edu.ph', 
    1, 
    1
);

-- ============================================================
-- COMPUTERS & INVENTORY
-- ============================================================

-- Enhanced computers table with repair tracking
CREATE TABLE computers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_tag TEXT UNIQUE NOT NULL,
    lab_id TEXT NOT NULL,
    computer_number INTEGER NOT NULL,
    
    -- Status with admin-managed options
    status TEXT CHECK(status IN (
        'okay_to_use',      -- ✅ Okay to Use
        'working',          -- ✅ Working  
        'broken',           -- 🔴 Broken
        'in_need_of_repair',-- 🔧 In Need of Repair
        'maintenance',      -- 🛠️ Under Maintenance
        'offline',          -- ⚫ Offline
        'decommissioned'    -- 📦 Decommissioned
    )) DEFAULT 'okay_to_use',
    
    -- Repair urgency scale (set by Admin)
    repair_urgency TEXT CHECK(repair_urgency IN (
        'repair_now',    -- 🔴 Repair Now (Critical)
        'high_priority', -- 🟠 High Priority
        'repair_later',  -- 🟡 Repair Later
        'low_priority',  -- 🟢 Low Priority
        'scheduled'      -- 📅 Scheduled Maintenance
    )),
    
    -- Computer specifications
    specs_cpu TEXT,
    specs_ram TEXT,
    specs_storage TEXT,
    specs_os TEXT,
    
    -- Maintenance tracking
    last_maintenance DATE,
    next_scheduled_maintenance DATE,
    maintenance_notes TEXT,
    
    -- Audit fields
    created_by INTEGER REFERENCES users(id),
    updated_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(lab_id, computer_number)
);

-- ============================================================
-- CHECK-IN/CHECK-OUT SYSTEM (Physical Accountability)
-- ============================================================

CREATE TABLE computer_checkouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    computer_id INTEGER REFERENCES computers(id),
    
    -- Student information
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    student_course TEXT,
    
    -- Checkout details
    checked_out_by INTEGER REFERENCES users(id),
    checkout_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    expected_return_time DATETIME,
    actual_return_time DATETIME,
    purpose TEXT,
    
    -- Status tracking
    is_returned INTEGER DEFAULT 0,
    is_overdue INTEGER DEFAULT 0,
    overdue_alert_sent INTEGER DEFAULT 0,
    
    -- Return processing
    returned_to INTEGER REFERENCES users(id),
    condition_on_return TEXT,
    notes TEXT
);

-- ============================================================
-- ISSUES & FEEDBACK SYSTEM (Student + Admin)
-- ============================================================

CREATE TABLE issue_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    computer_id INTEGER REFERENCES computers(id),
    
    -- Reporter information (can be scholar student)
    reported_by INTEGER REFERENCES users(id),
    reporter_role TEXT, -- Store role at time of report
    
    -- Issue details (from feedback form)
    issue_category TEXT CHECK(issue_category IN (
        'damaged_equipment',    -- 💥 Damaged Equipment
        'no_internet',          -- 📡 No Internet Connection
        'slow_performance',     -- 🐢 Slow Performance
        'hardware_problem',     -- 🔧 Hardware Problem
        'software_issue',       -- 💻 Software Issue
        'peripheral_issue',     -- 🖱️ Peripheral Issue (mouse, keyboard, monitor)
        'power_issue',          -- ⚡ Power/Startup Issue
        'network_issue',        -- 🌐 Network/LAN Issue
        'other'                 -- ❓ Other
    )) NOT NULL,
    
    -- Detailed description
    description TEXT NOT NULL,
    
    -- Priority (can be suggested by scholar, confirmed by admin)
    suggested_priority TEXT CHECK(suggested_priority IN ('critical', 'high', 'medium', 'low')),
    assigned_priority TEXT CHECK(assigned_priority IN ('critical', 'high', 'medium', 'low')),
    
    -- Status workflow
    status TEXT CHECK(status IN (
        'pending_review',    -- ⏳ Submitted, awaiting admin review
        'validated',         -- ✅ Validated by admin
        'in_progress',       -- 🛠️ Being fixed
        'resolved',          -- ✅ Fixed and verified
        'closed_invalid',    -- ❌ Invalid report
        'deferred'           -- ⏸️ Deferred to later
    )) DEFAULT 'pending_review',
    
    -- Assignment and resolution
    assigned_to INTEGER REFERENCES users(id),
    validated_by INTEGER REFERENCES users(id),
    resolved_by INTEGER REFERENCES users(id),
    
    -- Timestamps
    reported_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    validated_date DATETIME,
    started_date DATETIME,
    resolved_date DATETIME,
    
    -- Resolution details
    resolution_notes TEXT,
    actual_fix_description TEXT,
    
    -- For scholar student satisfaction
    reporter_satisfied INTEGER,
    reporter_feedback TEXT
);

-- ============================================================
-- AUDIT LOGS (Security & Accountability)
-- ============================================================

CREATE TABLE audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    username TEXT, -- Denormalized for integrity
    role TEXT,
    
    action_type TEXT CHECK(action_type IN (
        'login', 'logout', 'login_failed',
        'user_created', 'user_updated', 'user_deleted', 'user_approved',
        'computer_created', 'computer_updated', 'computer_deleted',
        'status_changed', 'urgency_changed',
        'checkout_created', 'checkout_returned', 'checkout_overdue',
        'issue_reported', 'issue_validated', 'issue_assigned', 'issue_resolved',
        'maintenance_scheduled', 'maintenance_completed',
        'decommissioned', 'report_generated'
    )) NOT NULL,
    
    target_type TEXT, -- 'user', 'computer', 'issue', 'checkout'
    target_id TEXT,
    
    old_value TEXT, -- JSON or text of previous state
    new_value TEXT, -- JSON or text of new state
    
    -- Context
    ip_address TEXT,
    user_agent TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- MAINTENANCE SCHEDULE (Admin-managed)
-- ============================================================

CREATE TABLE maintenance_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    computer_id INTEGER REFERENCES computers(id),
    
    -- Scheduled by
    scheduled_by INTEGER REFERENCES users(id),
    
    -- Maintenance details
    maintenance_type TEXT CHECK(maintenance_type IN (
        'routine_cleaning',
        'hardware_check',
        'software_update',
        'full_service',
        'repair'
    )),
    
    scheduled_date DATE NOT NULL,
    scheduled_time TIME,
    estimated_duration_minutes INTEGER,
    
    -- Assignment
    assigned_technician INTEGER REFERENCES users(id),
    
    -- Status
    status TEXT CHECK(status IN ('scheduled', 'in_progress', 'completed', 'cancelled', 'overdue')) DEFAULT 'scheduled',
    
    -- Completion
    started_at DATETIME,
    completed_at DATETIME,
    completion_notes TEXT,
    parts_used TEXT, -- JSON array
    
    -- Reminders
    reminder_sent INTEGER DEFAULT 0,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- INVENTORY AUDIT (Physical Verification)
-- ============================================================

CREATE TABLE inventory_audits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    
    audit_name TEXT NOT NULL,
    started_by INTEGER REFERENCES users(id),
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    
    status TEXT CHECK(status IN ('in_progress', 'completed', 'cancelled')) DEFAULT 'in_progress',
    
    -- Results summary
    total_computers INTEGER,
    found_computers INTEGER,
    missing_computers INTEGER,
    issues_found INTEGER
);

CREATE TABLE inventory_audit_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    audit_id INTEGER REFERENCES inventory_audits(id),
    computer_id INTEGER REFERENCES computers(id),
    
    -- Scan/verification
    scanned_by INTEGER REFERENCES users(id),
    scanned_at DATETIME,
    scan_method TEXT CHECK(scan_method IN ('barcode', 'manual', 'rfid')),
    
    -- Status
    status TEXT CHECK(status IN ('found', 'missing', 'wrong_location', 'damaged')),
    notes TEXT,
    
    -- Physical condition
    physical_condition TEXT,
    asset_tag_verified INTEGER DEFAULT 0
);

-- ============================================================
-- NOTIFICATIONS & ALERTS
-- ============================================================

CREATE TABLE notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id), -- NULL = broadcast to all admins
    
    notification_type TEXT CHECK(notification_type IN (
        'overdue_checkout',
        'overdue_maintenance',
        'critical_issue',
        'new_issue_reported',
        'computer_offline_long',
        'inventory_missing',
        'system_alert'
    )),
    
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    
    -- Link to related entity
    related_type TEXT,
    related_id TEXT,
    
    -- Status
    is_read INTEGER DEFAULT 0,
    read_at DATETIME,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    priority TEXT CHECK(priority IN ('critical', 'high', 'medium', 'low')) DEFAULT 'medium'
);

-- ============================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================

-- View: Active checkouts with overdue status
CREATE VIEW active_checkouts AS
SELECT 
    c.*,
    comp.asset_tag,
    comp.lab_id,
    comp.computer_number,
    u.full_name as checked_out_by_name,
    CASE 
        WHEN c.expected_return_time < datetime('now') AND c.is_returned = 0 THEN 1 
        ELSE 0 
    END as is_overdue
FROM computer_checkouts c
JOIN computers comp ON c.computer_id = comp.id
JOIN users u ON c.checked_out_by = u.id
WHERE c.is_returned = 0;

-- View: Computers needing attention (admin dashboard)
CREATE VIEW computers_needing_attention AS
SELECT 
    c.*,
    COUNT(i.id) as open_issues,
    MAX(i.reported_date) as last_issue_date,
    CASE 
        WHEN c.repair_urgency = 'repair_now' THEN 1
        WHEN c.repair_urgency = 'high_priority' THEN 2
        WHEN c.status = 'broken' THEN 3
        WHEN c.status = 'in_need_of_repair' THEN 4
        ELSE 5
    END as attention_priority
FROM computers c
LEFT JOIN issue_reports i ON c.id = i.computer_id AND i.status IN ('pending_review', 'validated', 'in_progress')
WHERE c.status IN ('broken', 'in_need_of_repair', 'maintenance')
   OR c.repair_urgency IN ('repair_now', 'high_priority')
GROUP BY c.id;

-- View: Scholar student activity summary
CREATE VIEW scholar_activity_summary AS
SELECT 
    u.id,
    u.full_name,
    u.student_id,
    u.is_active,
    COUNT(DISTINCT i.id) as total_reports,
    COUNT(DISTINCT CASE WHEN i.status = 'resolved' THEN i.id END) as resolved_reports,
    MAX(i.reported_date) as last_report_date,
    u.created_at
FROM users u
LEFT JOIN issue_reports i ON u.id = i.reported_by
WHERE u.role = 'student'
GROUP BY u.id;

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active);
CREATE INDEX idx_computers_status ON computers(status);
CREATE INDEX idx_computers_urgency ON computers(repair_urgency);
CREATE INDEX idx_computers_lab ON computers(lab_id);
CREATE INDEX idx_issues_status ON issue_reports(status);
CREATE INDEX idx_issues_reporter ON issue_reports(reported_by);
CREATE INDEX idx_checkouts_returned ON computer_checkouts(is_returned);
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
