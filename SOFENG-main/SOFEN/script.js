/**
 * ACT LABORATORY MAINTENANCE SYSTEM
 * Complete JavaScript Implementation
 * 
 * Features:
 * - Role-Based Access Control (RBAC)
 * - Authentication & Session Management
 * - Computer Inventory Management
 * - User Management (Super Admin)
 * - Feedback System (Students)
 * - Activity Logging
 * - Check-in/Check-out System
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURATION & CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

const CONFIG = {
    SESSION_DURATION: 8 * 60 * 60 * 1000, // 8 hours
    DEFAULT_SUPER_ADMIN: {
        username: 'superadmin',
        password: 'Admin@ACT2026',
        role: 'super_admin',
        fullName: 'System Super Administrator',
        email: 'admin@act.edu.ph'
    },
    ROLES: {
        SUPER_ADMIN: 'super_admin',
        ADMIN: 'admin',
        SCHOLAR_STUDENT: 'student'
    },
    COMPUTER_STATUSES: {
        OKAY_TO_USE: { value: 'okay_to_use', label: '✅ Okay to Use', color: '#FFED00', bgColor: '#003087' },
        WORKING: { value: 'working', label: '✅ Working', color: '#FFED00', bgColor: '#003087' },
        BROKEN: { value: 'broken', label: '🔴 Broken', color: '#FFED00', bgColor: '#0066CC' },
        IN_NEED_OF_REPAIR: { value: 'in_need_of_repair', label: '🔧 Needs Repair', color: '#FFED00', bgColor: '#0066CC' },
        MAINTENANCE: { value: 'maintenance', label: '🛠️ Maintenance', color: '#003087', bgColor: '#FFED00' },
        UPGRADING: { value: 'upgrading', label: '⬆️ Upgrading', color: '#FFED00', bgColor: '#FFCC00' },
        REMOVED: { value: 'removed', label: '🗑️ Removed', color: '#FFED00', bgColor: '#dc2626' },
        OFFLINE: { value: 'offline', label: '⚫ Offline', color: '#FFED00', bgColor: '#002244' }
    },
    URGENCY_LEVELS: {
        REPAIR_NOW: { value: 'repair_now', label: '🔴 Repair NOW', priority: 1, color: '#FFED00' },
        HIGH_PRIORITY: { value: 'high_priority', label: '🟠 High Priority', priority: 2, color: '#FFCC00' },
        REPAIR_LATER: { value: 'repair_later', label: '🟡 Repair Later', priority: 3, color: '#003087' },
        LOW_PRIORITY: { value: 'low_priority', label: '🟢 Low Priority', priority: 4, color: '#0066CC' },
        SCHEDULED: { value: 'scheduled', label: '📅 Scheduled', priority: 5, color: '#002244' }
    },
    ISSUE_TYPES: {
        DAMAGED_EQUIPMENT: { value: 'damaged_equipment', label: '💥 Damaged Equipment', icon: 'hammer' },
        NO_INTERNET: { value: 'no_internet', label: '📡 No Internet', icon: 'wifi-off' },
        SLOW_PERFORMANCE: { value: 'slow_performance', label: '🐢 Slow PC', icon: 'gauge' },
        HARDWARE_PROBLEM: { value: 'hardware_problem', label: '🔧 Hardware Issue', icon: 'cpu' },
        SOFTWARE_ISSUE: { value: 'software_issue', label: '💻 Software Issue', icon: 'bug' },
        PERIPHERAL_ISSUE: { value: 'peripheral_issue', label: '🖱️ Peripheral Issue', icon: 'mouse' },
        POWER_ISSUE: { value: 'power_issue', label: '⚡ Power Issue', icon: 'power' },
        NETWORK_ISSUE: { value: 'network_issue', label: '🌐 Network Issue', icon: 'network' },
        OTHER: { value: 'other', label: '❓ Other', icon: 'help-circle' }
    },
    LABORATORIES: [
        { id: 'lab-1', name: 'Lab 1', floor: '3rd Floor' },
        { id: 'lab-2', name: 'Lab 2', floor: '3rd Floor' },
        { id: 'lab-3', name: 'Lab 3', floor: '3rd Floor' },
        { id: 'lab-4', name: 'Lab 4', floor: '3rd Floor' },
        { id: 'lab-5', name: 'Lab 5', floor: '3rd Floor' },
        { id: 'lab-6', name: 'Lab 6', floor: '3rd Floor' }
    ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// DATA STORAGE (localStorage Keys)
// ═══════════════════════════════════════════════════════════════════════════════

const STORAGE_KEYS = {
    USERS: 'act_users',
    COMPUTERS: 'act_computers',
    ISSUES: 'act_issues',
    ACTIVITY_LOGS: 'act_logs',
    SESSION: 'act_session',
    CHECKOUTS: 'act_checkouts'
};

// ═══════════════════════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════════

let currentUser = null;
let currentSection = 'login-section';
let selectedComputer = null;
let selectedUser = null;
let selectedStatus = null;
let selectedUrgency = null;

// ═══════════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', function() {
    initializeData();
    checkExistingSession();
    lucide.createIcons();
    
    // Setup enter key handlers
    document.getElementById('admin-password')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') login('admin');
    });
    
    document.getElementById('scholar-password')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') login('scholar');
    });
    
    // Setup registration form
    document.getElementById('register-form')?.addEventListener('submit', handleRegistration);
    
    // Setup feedback form
    document.getElementById('feedback-form')?.addEventListener('submit', handleFeedbackSubmit);
    
    // Setup issue category selection styling
    setupIssueCategorySelection();
});

// ═══════════════════════════════════════════════════════════════════════════════
// DATA INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════════

function initializeData() {
    // Initialize users if empty
    let users = getData(STORAGE_KEYS.USERS);
    if (!users || users.length === 0) {
        users = [{
            id: generateId(),
            username: CONFIG.DEFAULT_SUPER_ADMIN.username,
            password: CONFIG.DEFAULT_SUPER_ADMIN.password,
            role: CONFIG.DEFAULT_SUPER_ADMIN.role,
            fullName: CONFIG.DEFAULT_SUPER_ADMIN.fullName,
            email: CONFIG.DEFAULT_SUPER_ADMIN.email,
            isActive: true,
            isApproved: true,
            createdAt: new Date().toISOString()
        }];
        setData(STORAGE_KEYS.USERS, users);
    }
    
    // Initialize computers if empty
    let computers = getData(STORAGE_KEYS.COMPUTERS);
    if (!computers || computers.length === 0) {
        computers = generateSampleComputers();
        setData(STORAGE_KEYS.COMPUTERS, computers);
    }
    
    // Initialize empty arrays if not exist
    if (!getData(STORAGE_KEYS.ISSUES)) setData(STORAGE_KEYS.ISSUES, []);
    if (!getData(STORAGE_KEYS.ACTIVITY_LOGS)) setData(STORAGE_KEYS.ACTIVITY_LOGS, []);
    if (!getData(STORAGE_KEYS.CHECKOUTS)) setData(STORAGE_KEYS.CHECKOUTS, []);
}

function generateSampleComputers() {
    const computers = [];
    let id = 1;
    
    CONFIG.LABORATORIES.forEach(lab => {
        for (let i = 1; i <= 5; i++) {
            computers.push({
                id: `comp_${id++}`,
                labId: lab.id,
                labName: `${lab.name} - ${lab.floor}`,
                computerNumber: i,
                status: Math.random() > 0.7 ? 'in_need_of_repair' : 'okay_to_use',
                repairUrgency: Math.random() > 0.8 ? 'repair_now' : null,
                os: 'Windows 11',
                specs: { cpu: 'Intel i5', ram: '8GB', storage: '256GB SSD' },
                createdAt: new Date().toISOString()
            });
        }
    });
    
    return computers;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUTHENTICATION & SESSION MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════════

function switchLoginTab(tab) {
    document.getElementById('login-tab-admin').classList.toggle('active', tab === 'admin');
    document.getElementById('login-tab-scholar').classList.toggle('active', tab === 'scholar');
    
    document.getElementById('login-form-admin').classList.toggle('hidden', tab !== 'admin');
    document.getElementById('login-form-scholar').classList.toggle('hidden', tab !== 'scholar');
    
    lucide.createIcons();
}

function login(type) {
    const username = document.getElementById(type === 'admin' ? 'admin-username' : 'scholar-username').value.trim();
    const password = document.getElementById(type === 'admin' ? 'admin-password' : 'scholar-password').value;
    
    if (!username || !password) {
        showToast('Please enter both username and password', 'error');
        return;
    }
    
    const users = getData(STORAGE_KEYS.USERS);
    const user = users.find(u => u.username === username && u.password === password);
    
    if (!user) {
        showToast('Invalid username or password', 'error');
        return;
    }
    
    if (!user.isActive) {
        showToast('Your account has been deactivated', 'error');
        return;
    }
    
    if (user.role === 'student' && !user.isApproved) {
        showToast('Your account is pending approval from Super Admin', 'warning');
        return;
    }
    
    // Create session
    currentUser = {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        email: user.email,
        studentId: user.studentId
    };
    
    setData(STORAGE_KEYS.SESSION, {
        user: currentUser,
        timestamp: Date.now()
    });
    
    // Update last login
    user.lastLogin = new Date().toISOString();
    setData(STORAGE_KEYS.USERS, users);
    
    // Log activity
    logActivity('login', 'user', user.id, null, { role: user.role });
    
    showToast(`Welcome back, ${user.fullName}!`, 'success');
    
    console.log('DEBUG: Login successful, user role:', user.role, 'isApproved:', user.isApproved);
    
    // Show app container
    showAppContainer();
}

/**
 * Show logout confirmation modal
 */
function logout() {
    showModal('logout-modal');
}

/**
 * Confirm logout action
 */
function confirmLogout() {
    if (currentUser) {
        logActivity('logout', 'user', currentUser.id);
    }
    
    currentUser = null;
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    
    closeModal('logout-modal');
    showSection('login-section');
    document.getElementById('app-container').classList.add('hidden');
    
    showToast('Logged out successfully', 'info');
}

function checkExistingSession() {
    const session = getData(STORAGE_KEYS.SESSION);
    
    if (session && session.user) {
        const age = Date.now() - session.timestamp;
        
        if (age < CONFIG.SESSION_DURATION) {
            currentUser = session.user;
            showAppContainer();
        } else {
            localStorage.removeItem(STORAGE_KEYS.SESSION);
        }
    }
}

function showAppContainer() {
    document.getElementById('login-section').classList.add('hidden');
    document.getElementById('register-section').classList.add('hidden');
    document.getElementById('app-container').classList.remove('hidden');
    
    // Update UI based on role
    updateUIForRole();
    
    // Redirect based on role - students go to feedback, others to dashboard
    if (currentUser.role === 'student') {
        showSection('feedback-section');
    } else {
        showSection('dashboard-section');
    }
    
    // Start real-time updates
    startRealTimeUpdates();
}

// ═══════════════════════════════════════════════════════════════════════════════
// REGISTRATION (Students)
// ═══════════════════════════════════════════════════════════════════════════════

function showRegisterSection() {
    document.getElementById('login-section').classList.add('hidden');
    document.getElementById('register-section').classList.remove('hidden');
}

function showLoginSection() {
    document.getElementById('register-section').classList.add('hidden');
    document.getElementById('login-section').classList.remove('hidden');
}

function handleRegistration(e) {
    e.preventDefault();
    
    const fullname = document.getElementById('reg-fullname').value.trim();
    const studentid = document.getElementById('reg-studentid').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    
    if (password !== confirm) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 8) {
        showToast('Password must be at least 8 characters', 'error');
        return;
    }
    
    const users = getData(STORAGE_KEYS.USERS);
    
    if (users.some(u => u.username === username)) {
        showToast('Username already exists', 'error');
        return;
    }
    
    const newUser = {
        id: generateId(),
        username: username,
        password: password,
        role: 'student',
        fullName: fullname,
        studentId: studentid,
        isActive: true,
        isApproved: false,
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    setData(STORAGE_KEYS.USERS, users);
    
    showToast('Registration successful! Please wait for admin approval.', 'success');
    showLoginSection();
    
    document.getElementById('register-form').reset();
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROLE-BASED UI CONTROL
// ═══════════════════════════════════════════════════════════════════════════════

function updateUIForRole() {
    // Update user badge
    document.getElementById('current-user-name').textContent = currentUser.fullName;
    
    const badge = document.getElementById('user-role-badge');
    const roleLabels = {
        'super_admin': 'Super Admin',
        'admin': 'Admin',
        'student': 'Scholar'
    };
    
    const roleColors = {
        'super_admin': 'bg-[#FFED00] text-[#003087] border-2 border-[#003087]',
        'admin': 'bg-[#FFCC00] text-[#003087] border-2 border-[#0066CC]',
        'student': 'bg-[#003087] text-[#FFED00] border-2 border-[#FFED00]'
    };
    
    badge.className = `text-xs font-bold px-3 py-1.5 rounded-full ${roleColors[currentUser.role]}`;
    badge.innerHTML = `
        <i data-lucide="${currentUser.role === 'super_admin' ? 'crown' : currentUser.role === 'admin' ? 'user-cog' : 'graduation-cap'}" 
           style="width: 12px; height: 12px; display: inline; vertical-align: middle; margin-right: 4px;"></i>
        ${roleLabels[currentUser.role]}
    `;
    
    // Show/hide navigation based on role
    const navVisibility = {
        'super_admin': ['nav-dashboard', 'nav-computers', 'nav-users', 'nav-student-feedback', 'nav-logs'],
        'admin': ['nav-dashboard', 'nav-computers'],
        'student': ['nav-feedback']
    };
    
    // Hide all nav items first
    document.querySelectorAll('#main-nav button').forEach(btn => btn.classList.add('hidden'));
    
    // Show appropriate nav items
    const allowedNav = navVisibility[currentUser.role] || [];
    allowedNav.forEach(id => {
        document.getElementById(id)?.classList.remove('hidden');
    });
    
    // Hide sections that user can't access
    const sectionVisibility = {
        'super_admin': ['dashboard-section', 'computers-section', 'users-section', 'student-feedback-section', 'feedback-section', 'logs-section'],
        'admin': ['dashboard-section', 'computers-section'],
        'student': ['feedback-section']
    };
    
    document.querySelectorAll('.page-section').forEach(section => {
        if (section.id !== 'login-section' && section.id !== 'register-section') {
            const allowed = (sectionVisibility[currentUser.role] || []).includes(section.id);
            if (allowed) {
                section.classList.remove('hidden');
            } else {
                section.classList.add('hidden');
            }
        }
    });
    
    // Special permissions
    if (currentUser.role !== 'super_admin' && currentUser.role !== 'admin') {
        document.getElementById('btn-add-computer')?.classList.add('hidden');
    }
    
    lucide.createIcons();
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION NAVIGATION
// ═══════════════════════════════════════════════════════════════════════════════

function showSection(sectionId) {
    console.log('DEBUG: showSection called with:', sectionId, 'currentUser:', currentUser?.role);
    
    // Hide all sections
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show target section
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.remove('hidden');
        console.log('DEBUG: Section found and shown:', sectionId);
    } else {
        console.error('DEBUG: Section NOT FOUND:', sectionId);
    }
    currentSection = sectionId;
    
    // Update nav active state
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    const navMap = {
        'dashboard-section': 'nav-dashboard',
        'computers-section': 'nav-computers',
        'users-section': 'nav-users',
        'feedback-section': 'nav-feedback',
        'student-feedback-section': 'nav-student-feedback',
        'logs-section': 'nav-logs'
    };
    
    document.getElementById(navMap[sectionId])?.classList.add('active');
    
    // Load section data
    switch(sectionId) {
        case 'dashboard-section':
            loadDashboardData();
            break;
        case 'computers-section':
            loadComputersSection();
            break;
        case 'users-section':
            loadUsersSection();
            break;
        case 'feedback-section':
            loadFeedbackSection();
            break;
        case 'student-feedback-section':
            loadStudentFeedbackSection();
            break;
        case 'logs-section':
            loadLogsSection();
            break;
    }
    
    window.scrollTo(0, 0);
    lucide.createIcons();
}

// ═══════════════════════════════════════════════════════════════════════════════
// DASHBOARD SECTION
// ═══════════════════════════════════════════════════════════════════════════════

function loadDashboardData() {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    
    // Update stats
    document.getElementById('dash-total-computers').textContent = computers.length;
    document.getElementById('dash-operational').textContent = 
        computers.filter(c => ['okay_to_use', 'working'].includes(c.status)).length;
    document.getElementById('dash-needs-repair').textContent = 
        computers.filter(c => c.status === 'in_need_of_repair' || c.status === 'broken').length;
    document.getElementById('dash-pending-reports').textContent = 
        issues.filter(i => i.status === 'pending_review').length;
    
    // Load recent activity
    const logs = getData(STORAGE_KEYS.ACTIVITY_LOGS) || [];
    const recentLogs = logs.slice(-10).reverse();
    
    const activityList = document.getElementById('recent-activity-list');
    if (recentLogs.length === 0) {
        activityList.innerHTML = '<p class="text-[#FFCC00] text-center py-4">No recent activity</p>';
    } else {
        activityList.innerHTML = recentLogs.map(log => `
            <div class="flex items-start gap-3 p-3 rounded-lg bg-[#003087] border border-[#FFED00]">
                <div class="p-2 rounded-lg bg-[#FFED00] text-[#003087]">
                    <i data-lucide="activity" style="width: 14px; height: 14px;"></i>
                </div>
                <div class="flex-1">
                    <p class="text-sm font-semibold text-[#FFED00]">${formatAction(log.action)}</p>
                    <p class="text-xs text-[#FFCC00]">${formatTime(log.timestamp)}</p>
                </div>
            </div>
        `).join('');
    }
    
    lucide.createIcons();
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPUTERS SECTION
// ═══════════════════════════════════════════════════════════════════════════════

function loadComputersSection() {
    filterComputers();
}

function filterComputers() {
    const search = document.getElementById('computer-search')?.value.toLowerCase() || '';
    const labFilter = document.getElementById('computer-filter-lab')?.value || 'all';
    const statusFilter = document.getElementById('computer-filter-status')?.value || 'all';
    
    let computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    
    // Apply filters
    computers = computers.filter(c => {
        const matchesSearch = !search || 
            c.computerNumber.toString().includes(search) ||
            c.labName.toLowerCase().includes(search);
        const matchesLab = labFilter === 'all' || c.labId === labFilter;
        const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
        return matchesSearch && matchesLab && matchesStatus;
    });
    
    // Render grid
    const grid = document.getElementById('computers-grid');
    
    if (computers.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-12 text-[#FFCC00]">
                <i data-lucide="monitor" style="width: 48px; height: 48px; display: block; margin: 0 auto 12px; opacity: 0.5;"></i>
                <p>No computers found</p>
            </div>
        `;
    } else {
        grid.innerHTML = computers.map(c => renderComputerCard(c)).join('');
    }
    
    lucide.createIcons();
}

function renderComputerCard(c) {
    const status = CONFIG.COMPUTER_STATUSES[c.status.toUpperCase().replace(/-/g, '_')] || 
                   CONFIG.COMPUTER_STATUSES.OKAY_TO_USE;
    const urgency = c.repairUrgency ? CONFIG.URGENCY_LEVELS[c.repairUrgency.toUpperCase().replace(/-/g, '_')] : null;
    
    const canEdit = currentUser.role === 'super_admin' || currentUser.role === 'admin';
    
    return `
        <div class="computer-card bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover-lift">
            <div class="p-5">
                <div class="flex items-start justify-between mb-4">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-xl flex items-center justify-center" 
                             style="background: ${status.bgColor}; color: ${status.color};">
                            <i data-lucide="monitor" style="width: 22px; height: 22px;"></i>
                        </div>
                        <div>
                            <p class="font-bold text-[#003087]">Computer #${c.computerNumber}</p>
                            <p class="text-xs text-[#FFED00] font-semibold">${c.labName}</p>
                        </div>
                    </div>
                    ${urgency ? `
                    <span class="px-2 py-1 rounded-lg text-xs font-bold" 
                          style="background: ${urgency.color}20; color: ${urgency.color}; border: 1px solid ${urgency.color}40;">
                        ${urgency.label}
                    </span>
                    ` : ''}
                </div>
                
                <div class="mb-4">
                    <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold" 
                          style="background: ${status.bgColor}; color: ${status.color}; border: 1px solid ${status.color}30;">
                        <span class="w-2 h-2 rounded-full" style="background: ${status.color};"></span>
                        ${status.label}
                    </span>
                </div>
                
                <div class="text-xs text-[#003087] mb-4">
                    <p>OS: ${c.os || 'Windows 11'}</p>
                    <p>CPU: ${c.specs?.cpu || 'Intel i5'}</p>
                </div>
                
                ${canEdit ? `
                <div class="flex gap-2">
                    <button onclick="viewComputerDetails('${c.id}')" 
                        class="flex-1 py-2.5 rounded-xl bg-purple-100 text-purple-700 font-bold text-sm hover:bg-purple-200 soft-trans flex items-center justify-center gap-2">
                        <i data-lucide="eye" style="width: 14px; height: 14px; pointer-events: none;"></i>
                        View
                    </button>
                    <button onclick="openEditComputerModal('${c.id}')" 
                        class="flex-1 py-2.5 rounded-xl bg-blue-100 text-blue-700 font-bold text-sm hover:bg-blue-200 soft-trans flex items-center justify-center gap-2">
                        <i data-lucide="edit-2" style="width: 14px; height: 14px; pointer-events: none;"></i>
                        Edit
                    </button>
                    <button onclick="deleteComputer('${c.id}')" 
                        class="py-2.5 px-3 rounded-xl bg-red-100 text-red-700 font-bold text-sm hover:bg-red-200 soft-trans flex items-center justify-center"
                        type="button">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px; pointer-events: none;"></i>
                    </button>
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

function openEditComputerModal(computerId) {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    selectedComputer = computers.find(c => c.id === computerId);
    
    if (!selectedComputer) return;
    
    document.getElementById('edit-computer-id').value = computerId;
    document.getElementById('edit-computer-subtitle').textContent = 
        `${selectedComputer.labName} - Computer #${selectedComputer.computerNumber}`;
    
    // Populate form fields
    document.getElementById('edit-status').value = selectedComputer.status;
    setEditStatus(selectedComputer.status);
    
    document.getElementById('edit-os').value = selectedComputer.os || 'Windows 11';
    document.getElementById('edit-cpu').value = selectedComputer.specs?.cpu || '';
    document.getElementById('edit-ram').value = selectedComputer.specs?.ram || '';
    document.getElementById('edit-storage').value = selectedComputer.specs?.storage || '';
    document.getElementById('edit-remarks').value = selectedComputer.remarks || '';
    
    // Reset upgrade and removal fields
    document.getElementById('log-upgrade').checked = false;
    document.getElementById('upgrade-fields').classList.add('hidden');
    document.getElementById('upgrade-type').value = '';
    document.getElementById('upgrade-details').value = '';
    
    document.getElementById('log-removal').checked = false;
    document.getElementById('removal-fields').classList.add('hidden');
    document.getElementById('removal-reason').value = '';
    document.getElementById('removal-notes').value = '';
    
    // Setup checkbox handlers
    document.getElementById('log-upgrade').addEventListener('change', function() {
        document.getElementById('upgrade-fields').classList.toggle('hidden', !this.checked);
    });
    document.getElementById('log-removal').addEventListener('change', function() {
        document.getElementById('removal-fields').classList.toggle('hidden', !this.checked);
    });
    
    showModal('edit-computer-modal');
}

function setEditStatus(status) {
    document.getElementById('edit-status').value = status;
    document.querySelectorAll('.edit-status-btn').forEach(btn => {
        const isSelected = btn.dataset.status === status;
        btn.classList.toggle('ring-2', isSelected);
        btn.classList.toggle('ring-offset-2', isSelected);
        btn.classList.toggle('ring-purple-500', isSelected);
    });
}

function saveEditComputer() {
    if (!selectedComputer) return;
    
    const oldStatus = selectedComputer.status;
    const oldSpecs = { ...selectedComputer.specs };
    
    // Update computer data
    selectedComputer.status = document.getElementById('edit-status').value;
    selectedComputer.os = document.getElementById('edit-os').value;
    selectedComputer.specs = {
        cpu: document.getElementById('edit-cpu').value,
        ram: document.getElementById('edit-ram').value,
        storage: document.getElementById('edit-storage').value
    };
    selectedComputer.remarks = document.getElementById('edit-remarks').value;
    selectedComputer.updatedAt = new Date().toISOString();
    selectedComputer.updatedBy = currentUser.id;
    selectedComputer.updatedByName = currentUser.fullName;
    
    // Save to storage
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const index = computers.findIndex(c => c.id === selectedComputer.id);
    if (index !== -1) {
        computers[index] = selectedComputer;
        setData(STORAGE_KEYS.COMPUTERS, computers);
    }
    
    // Log status change
    if (oldStatus !== selectedComputer.status) {
        logActivity('status_changed', 'computer', selectedComputer.id, 
            { status: oldStatus }, { status: selectedComputer.status });
    }
    
    // Log upgrade if checkbox is checked
    if (document.getElementById('log-upgrade').checked) {
        const upgradeType = document.getElementById('upgrade-type').value;
        const upgradeDetails = document.getElementById('upgrade-details').value;
        if (upgradeType) {
            logActivity('computer_upgraded', 'computer', selectedComputer.id,
                { specs: oldSpecs },
                { specs: selectedComputer.specs, upgradeType, upgradeDetails });
        }
    }
    
    // Log removal if checkbox is checked
    if (document.getElementById('log-removal').checked) {
        const removalReason = document.getElementById('removal-reason').value;
        const removalNotes = document.getElementById('removal-notes').value;
        if (removalReason) {
            logActivity('computer_removed', 'computer', selectedComputer.id,
                { status: oldStatus, inLab: true },
                { status: 'removed', inLab: false, removalReason, removalNotes });
        }
    }
    
    // Log specs change if different
    if (JSON.stringify(oldSpecs) !== JSON.stringify(selectedComputer.specs)) {
        logActivity('specs_updated', 'computer', selectedComputer.id,
            { specs: oldSpecs }, { specs: selectedComputer.specs });
    }
    
    closeModal('edit-computer-modal');
    filterComputers();
    loadDashboardData();
    showToast('Computer updated successfully', 'success');
}

// Global refresh interval for real-time updates
let refreshInterval = null;
let lastKnownComputersCount = 0;
let lastKnownUsersCount = 0;
let lastKnownDeletedCount = 0;

function startRealTimeUpdates() {
    // Initial counts
    lastKnownComputersCount = (getData(STORAGE_KEYS.COMPUTERS) || []).length;
    lastKnownUsersCount = (getData(STORAGE_KEYS.USERS) || []).length;
    lastKnownDeletedCount = (getData(DELETED_ITEMS_KEY) || []).length;
    
    // Refresh data every 2 seconds (more frequent for immediate updates)
    refreshInterval = setInterval(() => {
        checkForDataChanges();
    }, 2000);
}

function checkForDataChanges() {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const users = getData(STORAGE_KEYS.USERS) || [];
    const deletedItems = getData(DELETED_ITEMS_KEY) || [];
    
    const computersChanged = computers.length !== lastKnownComputersCount;
    const usersChanged = users.length !== lastKnownUsersCount;
    const deletedChanged = deletedItems.length !== lastKnownDeletedCount;
    
    // Update counts
    lastKnownComputersCount = computers.length;
    lastKnownUsersCount = users.length;
    lastKnownDeletedCount = deletedItems.length;
    
    // Refresh current section if data changed
    if (computersChanged || usersChanged || deletedChanged) {
        refreshCurrentSection();
    }
}

function refreshCurrentSection() {
    switch(currentSection) {
        case 'computers-section':
            filterComputers();
            break;
        case 'dashboard-section':
            loadDashboardData();
            break;
        case 'users-section':
            loadUsersSection();
            break;
        case 'logs-section':
            loadLogsSection();
            loadDeletedItemsSection();
            break;
    }
}

function stopRealTimeUpdates() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
    }
}

// Force immediate refresh across all sections
function forceGlobalRefresh() {
    loadDashboardData();
    
    if (currentSection === 'computers-section') filterComputers();
    if (currentSection === 'users-section') loadUsersSection();
    if (currentSection === 'logs-section') {
        loadLogsSection();
        loadDeletedItemsSection();
    }
}

// Validation Panel System
function showValidationPanel(options) {
    const {
        title,
        message,
        itemName,
        warnings = [],
        onConfirm,
        onCancel,
        confirmText = 'Confirm',
        cancelText = 'Cancel',
        confirmClass = 'bg-red-600 hover:bg-red-700',
        dangerLevel = 'medium'
    } = options;

    // Create validation panel if it doesn't exist
    let panel = document.getElementById('validation-panel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'validation-panel';
        panel.className = 'fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] hidden items-center justify-center';
        document.body.appendChild(panel);
    }

    const dangerColors = {
        low: 'border-yellow-400 bg-yellow-50',
        medium: 'border-orange-400 bg-orange-50',
        high: 'border-red-500 bg-red-50'
    };

    const iconColors = {
        low: 'text-yellow-500',
        medium: 'text-orange-500',
        high: 'text-red-500'
    };

    panel.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 border-t-4 ${dangerColors[dangerLevel]}">
            <div class="flex items-start gap-4 mb-4">
                <div class="p-3 rounded-full bg-gray-100">
                    <i data-lucide="alert-triangle" class="${iconColors[dangerLevel]}" style="width: 24px; height: 24px;"></i>
                </div>
                <div class="flex-1">
                    <h3 class="text-lg font-bold text-gray-800">${title}</h3>
                    <p class="text-sm text-gray-600 mt-1">${message}</p>
                    ${itemName ? `<p class="text-sm font-semibold text-gray-800 mt-2 bg-gray-100 p-2 rounded-lg">${itemName}</p>` : ''}
                </div>
            </div>
            
            ${warnings.length > 0 ? `
            <div class="mb-4 p-3 rounded-lg bg-red-50 border border-red-200">
                <p class="text-xs font-bold text-red-700 mb-2">⚠️ Warnings:</p>
                <ul class="text-xs text-red-600 space-y-1">
                    ${warnings.map(w => `<li>• ${w}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
            
            <div class="flex gap-3 justify-end">
                <button id="validation-cancel" class="px-5 py-2.5 rounded-xl border-2 border-gray-200 font-bold text-gray-600 hover:bg-gray-50 soft-trans">
                    ${cancelText}
                </button>
                <button id="validation-confirm" class="px-5 py-2.5 rounded-xl text-white font-bold soft-trans ${confirmClass}">
                    ${confirmText}
                </button>
            </div>
        </div>
    `;

    panel.classList.remove('hidden');
    panel.classList.add('flex');
    lucide.createIcons();

    // Event handlers
    document.getElementById('validation-cancel').onclick = () => {
        panel.classList.add('hidden');
        panel.classList.remove('flex');
        if (onCancel) onCancel();
    };

    document.getElementById('validation-confirm').onclick = () => {
        panel.classList.add('hidden');
        panel.classList.remove('flex');
        if (onConfirm) onConfirm();
    };

    // Close on backdrop click
    panel.onclick = (e) => {
        if (e.target === panel) {
            panel.classList.add('hidden');
            panel.classList.remove('flex');
            if (onCancel) onCancel();
        }
    };
}

// Reset Panel State Function
function resetPanelState(section) {
    switch(section) {
        case 'computers':
            document.getElementById('computer-search').value = '';
            document.getElementById('computer-filter-lab').value = 'all';
            document.getElementById('computer-filter-status').value = 'all';
            selectedComputer = null;
            computerToDelete = null;
            filterComputers();
            break;
        case 'users':
            selectedUser = null;
            userToDelete = null;
            loadUsersSection();
            break;
        case 'feedback':
            document.getElementById('feedback-form')?.reset();
            document.getElementById('feedback-computer').disabled = true;
            loadFeedbackSection();
            break;
        case 'dashboard':
            loadDashboardData();
            break;
    }
}

let computerToDelete = null;
let userToDelete = null;

function confirmDeleteComputer(computerId) {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    computerToDelete = computers.find(c => c.id === computerId);
    
    if (!computerToDelete) return;
    
    showValidationPanel({
        title: 'Delete Computer Permanently?',
        message: 'This action cannot be undone. The computer will be permanently removed from the system.',
        itemName: `Computer #${computerToDelete.computerNumber} in ${computerToDelete.labName}`,
        warnings: [
            'All computer data will be lost',
            'Associated reports will be orphaned',
            'This action is logged for audit purposes'
        ],
        dangerLevel: 'high',
        confirmText: 'Yes, Delete',
        cancelText: 'Cancel',
        confirmClass: 'bg-red-600 hover:bg-red-700',
        onConfirm: () => {
            executeDeleteComputer();
        },
        onCancel: () => {
            computerToDelete = null;
        }
    });
}

function executeDeleteComputer() {
    if (!computerToDelete) return;
    
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const updated = computers.filter(c => c.id !== computerToDelete.id);
    
    setData(STORAGE_KEYS.COMPUTERS, updated);
    
    // Log deletion
    logActivity('computer_deleted', 'computer', computerToDelete.id,
        { computerNumber: computerToDelete.computerNumber, labName: computerToDelete.labName },
        null);
    
    computerToDelete = null;
    
    // Reset and refresh
    resetPanelState('computers');
    showToast('Computer permanently deleted', 'success');
}

function openComputerModal(computerId) {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    selectedComputer = computers.find(c => c.id === computerId);
    
    if (!selectedComputer) return;
    
    document.getElementById('modal-computer-id').value = computerId;
    document.getElementById('computer-modal-subtitle').textContent = 
        `${selectedComputer.labName} - Computer #${selectedComputer.computerNumber}`;
    
    // Reset selections
    selectedStatus = selectedComputer.status;
    selectedUrgency = selectedComputer.repairUrgency;
    
    // Update UI
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.status === selectedStatus);
    });
    
    document.querySelectorAll('.urgency-btn').forEach(btn => {
        btn.style.boxShadow = btn.dataset.urgency === selectedUrgency ? `0 0 0 3px ${btn.style.borderColor}` : '';
    });
    
    showModal('computer-modal');
}

function setComputerStatus(status) {
    selectedStatus = status;
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.status === status);
    });
}

function setUrgency(urgency) {
    selectedUrgency = urgency;
    document.querySelectorAll('.urgency-btn').forEach(btn => {
        btn.style.boxShadow = btn.dataset.urgency === urgency ? `0 0 0 3px ${btn.style.borderColor}` : '';
    });
}

function saveComputerChanges() {
    if (!selectedComputer) return;
    
    const oldStatus = selectedComputer.status;
    const oldUrgency = selectedComputer.repairUrgency;
    
    selectedComputer.status = selectedStatus || oldStatus;
    selectedComputer.repairUrgency = selectedUrgency;
    selectedComputer.updatedAt = new Date().toISOString();
    selectedComputer.updatedBy = currentUser.id;
    
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const index = computers.findIndex(c => c.id === selectedComputer.id);
    if (index !== -1) {
        computers[index] = selectedComputer;
        setData(STORAGE_KEYS.COMPUTERS, computers);
    }
    
    // Log activity
    if (oldStatus !== selectedStatus) {
        logActivity('status_changed', 'computer', selectedComputer.id, 
            { status: oldStatus }, { status: selectedStatus });
    }
    
    if (oldUrgency !== selectedUrgency) {
        logActivity('urgency_changed', 'computer', selectedComputer.id,
            { urgency: oldUrgency }, { urgency: selectedUrgency });
    }
    
    closeModal('edit-computer-modal');
    resetPanelState('computers');
    showToast('Computer updated successfully', 'success');
}

/**
 * View Computer Details with Feedback Statistics
 */
function viewComputerDetails(computerId) {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const computer = computers.find(c => c.id === computerId);
    
    if (!computer) return;
    
    // Get feedback for this computer
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    const computerIssues = issues.filter(i => i.computerId === computerId);
    
    // Aggregate feedback by issue type
    const issueTypeCounts = {};
    const issueTypeLabels = {
        'damaged_equipment': 'Damaged Equipment',
        'no_internet': 'No Internet',
        'slow_performance': 'Slow Performance',
        'hardware_problem': 'Hardware Problem',
        'software_issue': 'Software Issue',
        'power_problem': 'Power Issue',
        'peripheral_issue': 'Peripheral Issue',
        'display_issue': 'Display Issue',
        'noise_issue': 'Unusual Noise',
        'overheating': 'Overheating',
        'other': 'Other'
    };
    
    computerIssues.forEach(issue => {
        const type = issue.issueType || 'other';
        issueTypeCounts[type] = (issueTypeCounts[type] || 0) + 1;
    });
    
    // Calculate total and percentages
    const totalIssues = computerIssues.length;
    const issueStats = Object.entries(issueTypeCounts)
        .map(([type, count]) => ({
            type,
            label: issueTypeLabels[type] || type,
            count,
            percentage: totalIssues > 0 ? Math.round((count / totalIssues) * 100) : 0
        }))
        .sort((a, b) => b.count - a.count);
    
    // Get recent feedback details
    const recentIssues = computerIssues
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    
    // Build modal content
    const status = CONFIG.COMPUTER_STATUSES[computer.status?.toUpperCase().replace(/-/g, '_')] || 
                   CONFIG.COMPUTER_STATUSES.OKAY_TO_USE;
    
    let feedbackPollHTML = '';
    if (issueStats.length === 0) {
        feedbackPollHTML = `
            <div class="text-center py-6 text-gray-500">
                <i data-lucide="message-circle" style="width: 48px; height: 48px; display: block; margin: 0 auto 12px; opacity: 0.3;"></i>
                <p class="font-semibold">No feedback yet</p>
                <p class="text-sm">This computer hasn't received any student reports</p>
            </div>
        `;
    } else {
        feedbackPollHTML = `
            <div class="space-y-3">
                <div class="flex items-center justify-between mb-4">
                    <h4 class="font-bold text-gray-800">Issue Type Distribution</h4>
                    <span class="text-sm text-gray-600">${totalIssues} total reports</span>
                </div>
                ${issueStats.map(stat => `
                    <div class="relative">
                        <div class="flex items-center justify-between mb-1">
                            <span class="text-sm font-medium text-gray-700">${stat.label}</span>
                            <span class="text-sm font-bold text-gray-900">${stat.count} (${stat.percentage}%)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                            <div class="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-500" 
                                 style="width: ${stat.percentage}%"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    // Recent feedback list
    let recentFeedbackHTML = '';
    if (recentIssues.length > 0) {
        recentFeedbackHTML = `
            <div class="mt-6">
                <h4 class="font-bold text-gray-800 mb-3">Recent Feedback</h4>
                <div class="space-y-3 max-h-48 overflow-y-auto">
                    ${recentIssues.map(issue => {
                        const typeLabel = issueTypeLabels[issue.issueType] || issue.issueType;
                        const typeColors = {
                            'damaged_equipment': 'bg-red-100 text-red-700',
                            'no_internet': 'bg-orange-100 text-orange-700',
                            'slow_performance': 'bg-amber-100 text-amber-700',
                            'hardware_problem': 'bg-purple-100 text-purple-700',
                            'software_issue': 'bg-blue-100 text-blue-700',
                            'power_problem': 'bg-yellow-100 text-yellow-700',
                            'peripheral_issue': 'bg-teal-100 text-teal-700',
                            'display_issue': 'bg-indigo-100 text-indigo-700',
                            'noise_issue': 'bg-pink-100 text-pink-700',
                            'overheating': 'bg-red-100 text-red-700',
                            'other': 'bg-gray-100 text-gray-700'
                        };
                        const badgeClass = typeColors[issue.issueType] || 'bg-gray-100 text-gray-700';
                        
                        return `
                            <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                                <div class="flex items-start justify-between mb-2">
                                    <span class="px-2 py-1 rounded text-xs font-bold ${badgeClass}">${typeLabel}</span>
                                    <span class="text-xs text-gray-500">${formatTime(issue.createdAt)}</span>
                                </div>
                                <p class="text-sm text-gray-700 line-clamp-2">${issue.description}</p>
                                <div class="mt-2 flex items-center gap-3 text-xs text-gray-500">
                                    <span>By: ${issue.reporterName}</span>
                                    ${issue.satisfactionRating ? `<span>Rating: ${'⭐'.repeat(issue.satisfactionRating)}</span>` : ''}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }
    
    // Create modal content
    const modalContent = `
        <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="computer-view-modal">
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
                <div class="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50 flex items-center justify-between">
                    <div>
                        <h3 class="text-lg font-bold text-gray-800">Computer Details</h3>
                        <p class="text-sm text-gray-600">${computer.labName} - Computer #${computer.computerNumber}</p>
                    </div>
                    <button onclick="closeComputerViewModal()" class="p-2 rounded-lg hover:bg-gray-100 text-gray-400">
                        <i data-lucide="x" style="width: 20px; height: 20px;"></i>
                    </button>
                </div>
                
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                    <!-- Computer Info -->
                    <div class="grid grid-cols-2 gap-4 mb-6">
                        <div class="bg-gray-50 rounded-xl p-4 border border-gray-200">
                            <p class="text-xs text-gray-500 mb-1">Status</p>
                            <div class="flex items-center gap-2">
                                <span class="w-3 h-3 rounded-full" style="background: ${status.color};"></span>
                                <span class="font-bold" style="color: ${status.color};">${status.label}</span>
                            </div>
                        </div>
                        <div class="bg-gray-50 rounded-xl p-4 border border-gray-200">
                            <p class="text-xs text-gray-500 mb-1">Operating System</p>
                            <p class="font-bold text-gray-800">${computer.os || 'Windows 11'}</p>
                        </div>
                        <div class="bg-gray-50 rounded-xl p-4 border border-gray-200">
                            <p class="text-xs text-gray-500 mb-1">Specifications</p>
                            <p class="text-sm text-gray-700">${computer.specs?.cpu || 'Intel i5'} | ${computer.specs?.ram || '8GB'} | ${computer.specs?.storage || '256GB SSD'}</p>
                        </div>
                        <div class="bg-gray-50 rounded-xl p-4 border border-gray-200">
                            <p class="text-xs text-gray-500 mb-1">Total Reports</p>
                            <p class="font-bold text-gray-800">${totalIssues} feedback${totalIssues !== 1 ? 's' : ''}</p>
                        </div>
                    </div>
                    
                    <!-- Feedback Poll Section -->
                    <div class="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
                        <h3 class="font-bold text-purple-800 mb-4 flex items-center gap-2">
                            <i data-lucide="bar-chart-2" style="width: 20px; height: 20px;"></i>
                            Student Feedback Poll
                        </h3>
                        ${feedbackPollHTML}
                    </div>
                    
                    ${recentFeedbackHTML}
                </div>
                
                <div class="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
                    <button onclick="closeComputerViewModal()" class="px-5 py-2.5 rounded-xl bg-gray-200 text-gray-700 font-bold hover:bg-gray-300 soft-trans">
                        Close
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('computer-view-modal');
    if (existingModal) existingModal.remove();
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalContent);
    lucide.createIcons();
}

function closeComputerViewModal() {
    const modal = document.getElementById('computer-view-modal');
    if (modal) modal.remove();
}

function openAddComputerModal() {
    document.getElementById('add-computer-form').reset();
    showModal('add-computer-modal');
}

function saveNewComputer() {
    const labId = document.getElementById('new-computer-lab').value;
    const number = parseInt(document.getElementById('new-computer-number').value);
    const os = document.getElementById('new-computer-os').value;
    
    if (!labId || !number) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    const lab = CONFIG.LABORATORIES.find(l => l.id === labId);
    
    const newComputer = {
        id: generateId(),
        labId: labId,
        labName: `${lab.name} - ${lab.floor}`,
        computerNumber: number,
        status: 'okay_to_use',
        os: os,
        specs: { cpu: 'Intel i5', ram: '8GB', storage: '256GB SSD' },
        createdAt: new Date().toISOString(),
        createdBy: currentUser.id
    };
    
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    
    // Check for duplicate
    if (computers.some(c => c.labId === labId && c.computerNumber === number)) {
        showToast('Computer number already exists in this lab', 'error');
        return;
    }
    
    computers.push(newComputer);
    setData(STORAGE_KEYS.COMPUTERS, computers);
    
    logActivity('computer_created', 'computer', newComputer.id, null, { lab: lab.name, number: number });
    
    closeModal('add-computer-modal');
    resetPanelState('computers');
    showToast('Computer added successfully', 'success');
}

// ═══════════════════════════════════════════════════════════════════════════════
// USERS SECTION (Super Admin Only)
// ═══════════════════════════════════════════════════════════════════════════════

function loadUsersSection() {
    const users = getData(STORAGE_KEYS.USERS) || [];
    
    // Update stats
    document.getElementById('user-stat-total').textContent = users.length;
    document.getElementById('user-stat-super').textContent = users.filter(u => u.role === 'super_admin').length;
    document.getElementById('user-stat-admin').textContent = users.filter(u => u.role === 'admin').length;
    document.getElementById('user-stat-scholar').textContent = users.filter(u => u.role === 'student').length;
    
    // Render table
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = users.map(u => renderUserRow(u)).join('');
    
    lucide.createIcons();
}

function renderUserRow(user) {
    const roleLabels = {
        'super_admin': { label: 'Super Admin', class: 'role-super' },
        'admin': { label: 'Admin', class: 'role-admin' },
        'student': { label: 'Student', class: 'role-scholar' }
    };
    
    const role = roleLabels[user.role] || roleLabels.admin;
    
    return `
        <tr class="hover:bg-purple-50/50 soft-trans">
            <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${role.class}">
                        ${user.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <p class="font-semibold text-[#003087]">${user.fullName}</p>
                        <p class="text-xs text-[#FFED00]">@${user.username}</p>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-lg text-xs font-bold ${role.class}">
                    ${role.label}
                </span>
                ${user.role === 'student' && !user.isApproved ? 
                    '<span class="ml-2 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700">Pending</span>' : ''}
            </td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-full text-xs font-bold ${user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">
                    ${user.isActive ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-2">
                    ${user.role === 'student' && !user.isApproved ? `
                    <button onclick="approveUser('${user.id}')" class="p-2 rounded-lg hover:bg-green-100 text-green-600" title="Approve">
                        <i data-lucide="check" style="width: 16px; height: 16px;"></i>
                    </button>
                    ` : ''}
                    <button onclick="editUser('${user.id}')" class="p-2 rounded-lg hover:bg-blue-100 text-blue-600" title="Edit">
                        <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                    </button>
                    ${user.role !== 'super_admin' ? `
                    <button onclick="deleteUser('${user.id}')" class="p-2 rounded-lg hover:bg-red-100 text-red-600" title="Delete">
                        <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                    </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `;
}

function openUserModal(userId = null) {
    const isEdit = !!userId;
    const user = isEdit ? (getData(STORAGE_KEYS.USERS) || []).find(u => u.id === userId) : null;
    
    document.getElementById('user-modal-title').textContent = isEdit ? 'Edit User' : 'Create User';
    document.getElementById('user-id').value = userId || '';
    document.getElementById('user-role').value = user?.role || '';
    document.getElementById('user-fullname').value = user?.fullName || '';
    document.getElementById('user-username').value = user?.username || '';
    document.getElementById('user-studentid').value = user?.studentId || '';
    document.getElementById('user-active').checked = user?.isActive !== false;
    document.getElementById('user-password').value = '';
    
    document.getElementById('password-hint').textContent = isEdit ? '(leave blank to keep current)' : '';
    
    updateUserRoleFields();
    showModal('user-modal');
}

function editUser(userId) {
    openUserModal(userId);
}

function updateUserRoleFields() {
    const role = document.getElementById('user-role').value;
    const studentIdField = document.getElementById('student-id-field');
    const roleDesc = document.getElementById('role-description');
    
    // Show/hide student ID field
    studentIdField.classList.toggle('hidden', role !== 'student');
    document.getElementById('user-studentid').required = role === 'student';
    
    // Update role description
    const descriptions = {
        'super_admin': '<p class="text-pink-700 font-semibold">Super Admin</p><ul class="text-xs text-gray-600 mt-1 space-y-1"><li>• Full system access</li><li>• Manage all users</li><li>• View audit logs</li><li>• System configuration</li></ul>',
        'admin': '<p class="text-amber-700 font-semibold">Admin</p><ul class="text-xs text-gray-600 mt-1 space-y-1"><li>• Manage computer status</li><li>• Set repair urgency</li><li>• View all reports</li><li>• Cannot delete computers</li></ul>',
        'student': '<p class="text-blue-700 font-semibold">Student</p><ul class="text-xs text-gray-600 mt-1 space-y-1"><li>• Submit feedback/reports only</li><li>• View computer status</li><li>• Cannot manage inventory</li><li>• Requires approval</li></ul>'
    };
    
    roleDesc.innerHTML = descriptions[role] || '<p class="text-gray-600">Select a role to see permissions...</p>';
}

function saveUser() {
    const userId = document.getElementById('user-id').value;
    const role = document.getElementById('user-role').value;
    const fullname = document.getElementById('user-fullname').value.trim();
    const username = document.getElementById('user-username').value.trim();
    const studentId = document.getElementById('user-studentid').value.trim();
    const password = document.getElementById('user-password').value;
    const isActive = document.getElementById('user-active').checked;
    
    if (!role || !fullname || !username) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    if (role === 'student' && !studentId) {
        showToast('Student ID is required for Students', 'error');
        return;
    }
    
    const users = getData(STORAGE_KEYS.USERS) || [];
    
    // Check username uniqueness
    const existingUser = users.find(u => u.username === username && u.id !== userId);
    if (existingUser) {
        showToast('Username already exists', 'error');
        return;
    }
    
    if (userId) {
        // Edit existing
        const index = users.findIndex(u => u.id === userId);
        if (index !== -1) {
            const oldUser = { ...users[index] };
            
            // Security: Prevent changing super_admin role unless current user is super_admin
            if (oldUser.role === 'super_admin' && role !== 'super_admin' && currentUser?.role !== 'super_admin') {
                showToast('Only Super Admins can change Super Admin roles', 'error');
                return;
            }
            
            // Security: Prevent elevating to super_admin unless current user is super_admin
            if (role === 'super_admin' && oldUser.role !== 'super_admin' && currentUser?.role !== 'super_admin') {
                showToast('Only Super Admins can create Super Admin users', 'error');
                return;
            }
            
            users[index] = {
                ...users[index],
                role,
                fullName: fullname,
                username,
                studentId: role === 'student' ? studentId : null,
                isActive,
                ...(password && { password })
            };
            
            logActivity('user_updated', 'user', userId, 
                { role: oldUser.role, isActive: oldUser.isActive },
                { role, isActive });
        }
    } else {
        // Create new
        if (!password) {
            showToast('Password is required for new users', 'error');
            return;
        }
        
        const newUser = {
            id: generateId(),
            role,
            fullName: fullname,
            username,
            password,
            studentId: role === 'student' ? studentId : null,
            isActive,
            isApproved: role !== 'student',
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        logActivity('user_created', 'user', newUser.id, null, { role });
    }
    
    setData(STORAGE_KEYS.USERS, users);
    closeModal('user-modal');
    resetPanelState('users');
    showToast(userId ? 'User updated' : 'User created', 'success');
}

function approveUser(userId) {
    const users = getData(STORAGE_KEYS.USERS) || [];
    const user = users.find(u => u.id === userId);
    
    if (user) {
        user.isApproved = true;
        setData(STORAGE_KEYS.USERS, users);
        logActivity('user_approved', 'user', userId, { isApproved: false }, { isApproved: true });
        loadUsersSection();
        showToast(`Approved ${user.fullName}`, 'success');
    }
}

function deleteUser(userId) {
    const users = getData(STORAGE_KEYS.USERS) || [];
    const user = users.find(u => u.id === userId);
    
    if (!user) return;
    
    if (user.id === currentUser.id) {
        showToast('Cannot delete yourself', 'error');
        return;
    }
    
    if (user.role === 'super_admin') {
        const superCount = users.filter(u => u.role === 'super_admin').length;
        if (superCount <= 1) {
            showToast('Cannot delete the last Super Admin', 'error');
            return;
        }
    }
    
    showValidationPanel({
        title: 'Delete User?',
        message: 'This action cannot be undone. The user account will be permanently removed.',
        itemName: `${user.fullName} (${user.role})`,
        warnings: [
            'User will lose all access to the system',
            'User reports will be retained but orphaned',
            'This action is logged for audit purposes'
        ],
        dangerLevel: 'high',
        confirmText: 'Yes, Delete',
        cancelText: 'Cancel',
        confirmClass: 'bg-red-600 hover:bg-red-700',
        onConfirm: () => {
            executeDeleteUser(userId);
        }
    });
}

function executeDeleteUser(userId) {
    const users = getData(STORAGE_KEYS.USERS) || [];
    const user = users.find(u => u.id === userId);
    
    if (!user) return;
    
    const updated = users.filter(u => u.id !== userId);
    setData(STORAGE_KEYS.USERS, updated);
    
    logActivity('user_deleted', 'user', userId, { fullName: user.fullName }, null);
    
    resetPanelState('users');
    showToast('User deleted', 'success');
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEEDBACK SECTION (Students)
// ═══════════════════════════════════════════════════════════════════════════════

function loadFeedbackSection() {
    // Reset form
    document.getElementById('feedback-form').reset();
    document.getElementById('feedback-computer').disabled = true;
    
    // Load my reports
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    const myIssues = issues.filter(i => i.reportedBy === currentUser.id).slice(-5).reverse();
    
    const list = document.getElementById('my-reports-list');
    if (myIssues.length === 0) {
        list.innerHTML = '<p class="text-[#FFCC00] text-center py-4">No reports submitted yet</p>';
    } else {
        list.innerHTML = myIssues.map(issue => renderIssueCard(issue)).join('');
    }
    
    lucide.createIcons();
}

function loadFeedbackComputers() {
    const labId = document.getElementById('feedback-lab').value;
    const select = document.getElementById('feedback-computer');
    
    if (!labId) {
        select.innerHTML = '<option value="">— Select Lab First —</option>';
        select.disabled = true;
        return;
    }
    
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const labComputers = computers.filter(c => c.labId === labId);
    
    select.innerHTML = '<option value="">— Select Computer —</option>' +
        labComputers.map(c => `<option value="${c.id}">Computer #${c.computerNumber}</option>`).join('');
    
    select.disabled = false;
}

function setupIssueCategorySelection() {
    document.querySelectorAll('.issue-category').forEach(cat => {
        cat.addEventListener('click', function() {
            document.querySelectorAll('.issue-category').forEach(c => {
                c.querySelector('div').classList.remove('ring-2', 'ring-purple-500', 'bg-purple-50');
            });
            this.querySelector('div').classList.add('ring-2', 'ring-purple-500', 'bg-purple-50');
        });
    });
}

function handleFeedbackSubmit(e) {
    e.preventDefault();
    
    const computerId = document.getElementById('feedback-computer').value;
    const issueType = document.getElementById('feedback-issue-type').value;
    const priority = document.querySelector('input[name="issue-priority"]:checked')?.value || 'medium';
    const description = document.getElementById('feedback-description').value.trim();
    
    // New fields
    const satisfactionRating = document.querySelector('input[name="satisfaction-rating"]:checked')?.value || '5';
    const issueDuration = document.getElementById('feedback-duration').value;
    const affectedWork = document.querySelector('input[name="affected-work"]:checked')?.value || 'no';
    const reportedBefore = document.querySelector('input[name="reported-before"]:checked')?.value || 'no';
    
    if (!computerId || !issueType || !description) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const computer = computers.find(c => c.id === computerId);
    
    const newIssue = {
        id: generateId(),
        computerId,
        labId: computer.labId,
        computerNumber: computer.computerNumber,
        labName: computer.labName,
        issueType,
        priority,
        description,
        reportedBy: currentUser.id,
        reporterName: currentUser.fullName,
        status: 'pending_review',
        createdAt: new Date().toISOString(),
        // New enhanced fields
        satisfactionRating: parseInt(satisfactionRating),
        issueDuration,
        affectedWork,
        reportedBefore
    };
    
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    issues.push(newIssue);
    setData(STORAGE_KEYS.ISSUES, issues);
    
    logActivity('issue_reported', 'issue', newIssue.id, null, { 
        type: issueType, computer: computer.computerNumber, lab: computer.labName, rating: satisfactionRating 
    });
    
    showToast('Report submitted successfully!', 'success');
    document.getElementById('feedback-form').reset();
    document.getElementById('feedback-computer').disabled = true;
    
    // Reset and reload
    resetPanelState('feedback');
    loadDashboardData();
}

function renderIssueCard(issue) {
    const typeLabels = {
        'damaged_equipment': { label: 'Damaged Equipment', color: 'red' },
        'no_internet': { label: 'No Internet', color: 'orange' },
        'slow_performance': { label: 'Slow PC', color: 'amber' },
        'hardware_problem': { label: 'Hardware Issue', color: 'purple' },
        'software_issue': { label: 'Software Issue', color: 'blue' },
        'peripheral_issue': { label: 'Peripheral Issue', color: 'teal' },
        'power_issue': { label: 'Power Issue', color: 'yellow' },
        'network_issue': { label: 'Network Issue', color: 'indigo' },
        'other': { label: 'Other', color: 'gray' }
    };
    
    const type = typeLabels[issue.issueType] || typeLabels.other;
    const colorClasses = {
        red: 'bg-red-100 text-red-700',
        orange: 'bg-orange-100 text-orange-700',
        amber: 'bg-amber-100 text-amber-700',
        purple: 'bg-purple-100 text-purple-700',
        blue: 'bg-blue-100 text-blue-700',
        teal: 'bg-teal-100 text-teal-700',
        yellow: 'bg-yellow-100 text-yellow-700',
        indigo: 'bg-indigo-100 text-indigo-700',
        gray: 'bg-gray-100 text-gray-700'
    };
    
    const statusLabels = {
        'pending_review': { label: 'Pending Review', class: 'bg-amber-100 text-amber-700' },
        'validated': { label: 'Validated', class: 'bg-blue-100 text-blue-700' },
        'in_progress': { label: 'In Progress', class: 'bg-purple-100 text-purple-700' },
        'resolved': { label: 'Resolved', class: 'bg-green-100 text-green-700' },
        'closed': { label: 'Closed', class: 'bg-gray-100 text-gray-700' }
    };
    
    const status = statusLabels[issue.status] || statusLabels.pending_review;
    
    return `
        <div class="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <div class="flex items-start justify-between mb-2">
                <div>
                    <span class="px-2 py-1 rounded-lg text-xs font-bold ${colorClasses[type.color]}">
                        ${type.label}
                    </span>
                    <span class="ml-2 px-2 py-1 rounded-lg text-xs font-bold ${status.class}">
                        ${status.label}
                    </span>
                </div>
                <span class="text-xs text-gray-500">${formatTime(issue.createdAt)}</span>
            </div>
            <p class="font-semibold text-gray-800">${issue.labName} - Computer #${issue.computerNumber}</p>
            <p class="text-sm text-gray-600 mt-1 line-clamp-2">${issue.description}</p>
        </div>
    `;
}

// ═══════════════════════════════════════════════════════════════════════════════
// STUDENT FEEDBACK SECTION (Super Admin Only)
// ═══════════════════════════════════════════════════════════════════════════════

function loadStudentFeedbackSection() {
    filterStudentFeedback();
}

function filterStudentFeedback() {
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    
    // Get filter values
    const searchTerm = document.getElementById('feedback-search')?.value.toLowerCase() || '';
    const labFilter = document.getElementById('feedback-filter-lab')?.value || 'all';
    const priorityFilter = document.getElementById('feedback-filter-priority')?.value || 'all';
    const statusFilter = document.getElementById('feedback-filter-status')?.value || 'all';
    
    // Filter issues
    let filtered = issues.filter(issue => {
        const matchesSearch = !searchTerm || 
            issue.description?.toLowerCase().includes(searchTerm) ||
            issue.reporterName?.toLowerCase().includes(searchTerm) ||
            issue.labName?.toLowerCase().includes(searchTerm);
        
        const matchesLab = labFilter === 'all' || issue.labId === labFilter;
        const matchesPriority = priorityFilter === 'all' || issue.priority === priorityFilter;
        const matchesStatus = statusFilter === 'all' || issue.status === statusFilter;
        
        return matchesSearch && matchesLab && matchesPriority && matchesStatus;
    });
    
    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    // Update stats
    const totalReports = filtered.length;
    const criticalCount = filtered.filter(i => i.priority === 'critical').length;
    const pendingCount = filtered.filter(i => i.status === 'pending_review').length;
    const avgRating = filtered.length > 0 
        ? (filtered.reduce((sum, i) => sum + (i.satisfactionRating || 3), 0) / filtered.length).toFixed(1)
        : '0.0';
    
    document.getElementById('feedback-stat-total').textContent = totalReports;
    document.getElementById('feedback-stat-critical').textContent = criticalCount;
    document.getElementById('feedback-stat-pending').textContent = pendingCount;
    document.getElementById('feedback-stat-rating').textContent = avgRating;
    
    // Render table
    const tbody = document.getElementById('student-feedback-table-body');
    const emptyState = document.getElementById('student-feedback-empty');
    
    if (filtered.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        
        const typeLabels = {
            'damaged_equipment': 'Damaged Equipment',
            'no_internet': 'No Internet',
            'slow_performance': 'Slow PC',
            'hardware_problem': 'Hardware Issue',
            'software_issue': 'Software Issue',
            'power_problem': 'Power Issue',
            'peripheral_issue': 'Peripheral Issue',
            'display_issue': 'Display Issue',
            'noise_issue': 'Noise',
            'overheating': 'Overheating',
            'other': 'Other'
        };
        
        const priorityClasses = {
            'critical': 'bg-red-100 text-red-700',
            'high': 'bg-orange-100 text-orange-700',
            'medium': 'bg-amber-100 text-amber-700',
            'low': 'bg-green-100 text-green-700'
        };
        
        const statusClasses = {
            'pending_review': 'bg-amber-100 text-amber-700',
            'in_progress': 'bg-blue-100 text-blue-700',
            'resolved': 'bg-green-100 text-green-700',
            'closed': 'bg-gray-100 text-gray-700'
        };
        
        tbody.innerHTML = filtered.map(issue => `
            <tr class="hover:bg-purple-50/30">
                <td class="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                    ${formatTime(issue.createdAt)}
                </td>
                <td class="px-4 py-3 text-sm font-medium text-gray-800">
                    ${issue.reporterName || 'Unknown'}
                </td>
                <td class="px-4 py-3 text-sm text-gray-700">
                    ${issue.labName} - #${issue.computerNumber}
                </td>
                <td class="px-4 py-3">
                    <span class="px-2 py-1 rounded text-xs font-bold bg-purple-100 text-purple-700">
                        ${typeLabels[issue.issueType] || issue.issueType}
                    </span>
                </td>
                <td class="px-4 py-3">
                    <span class="px-2 py-1 rounded text-xs font-bold ${priorityClasses[issue.priority] || 'bg-gray-100'}">
                        ${issue.priority?.toUpperCase()}
                    </span>
                </td>
                <td class="px-4 py-3">
                    <span class="px-2 py-1 rounded text-xs font-bold ${statusClasses[issue.status] || 'bg-gray-100'}">
                        ${(issue.status || 'pending').replace('_', ' ').toUpperCase()}
                    </span>
                </td>
                <td class="px-4 py-3 text-center">
                    <button onclick="viewFeedbackDetails('${issue.id}')" class="p-2 rounded-lg hover:bg-blue-100 text-blue-600" title="View Details">
                        <i data-lucide="eye" style="width: 16px; height: 16px;"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    lucide.createIcons();
}

function viewFeedbackDetails(issueId) {
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    const issue = issues.find(i => i.id === issueId);
    
    if (!issue) {
        showToast('Feedback not found', 'error');
        return;
    }
    
    const typeLabels = {
        'damaged_equipment': 'Damaged Equipment',
        'no_internet': 'No Internet',
        'slow_performance': 'Slow PC',
        'hardware_problem': 'Hardware Issue',
        'software_issue': 'Software Issue',
        'power_problem': 'Power Issue',
        'peripheral_issue': 'Peripheral Issue',
        'display_issue': 'Display Issue',
        'noise_issue': 'Noise',
        'overheating': 'Overheating',
        'other': 'Other'
    };
    
    // Create modal content
    const modalContent = `
        <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="feedback-detail-modal">
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden">
                <div class="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50 flex items-center justify-between">
                    <h3 class="text-lg font-bold text-gray-800">Feedback Details</h3>
                    <button onclick="closeFeedbackDetailModal()" class="p-2 rounded-lg hover:bg-gray-100 text-gray-400">
                        <i data-lucide="x" style="width: 20px; height: 20px;"></i>
                    </button>
                </div>
                
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-120px)] space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                        <div class="bg-gray-50 rounded-lg p-3">
                            <p class="text-xs text-gray-500">Student</p>
                            <p class="font-semibold text-gray-800">${issue.reporterName}</p>
                        </div>
                        <div class="bg-gray-50 rounded-lg p-3">
                            <p class="text-xs text-gray-500">Submitted</p>
                            <p class="font-semibold text-gray-800">${formatTime(issue.createdAt)}</p>
                        </div>
                    </div>
                    
                    <div class="bg-gray-50 rounded-lg p-3">
                        <p class="text-xs text-gray-500">Computer</p>
                        <p class="font-semibold text-gray-800">${issue.labName} - Computer #${issue.computerNumber}</p>
                    </div>
                    
                    <div class="flex gap-2">
                        <span class="px-3 py-1 rounded-lg text-sm font-bold bg-purple-100 text-purple-700">
                            ${typeLabels[issue.issueType] || issue.issueType}
                        </span>
                        <span class="px-3 py-1 rounded-lg text-sm font-bold ${issue.priority === 'critical' ? 'bg-red-100 text-red-700' : issue.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-amber-100 text-amber-700'}">
                            ${issue.priority?.toUpperCase()}
                        </span>
                    </div>
                    
                    <div>
                        <p class="text-xs text-gray-500 mb-1">Description</p>
                        <p class="text-sm text-gray-800 bg-gray-50 rounded-lg p-3">${issue.description}</p>
                    </div>
                    
                    ${issue.satisfactionRating ? `
                    <div>
                        <p class="text-xs text-gray-500 mb-1">Student Rating</p>
                        <div class="flex items-center gap-1">
                            ${'⭐'.repeat(issue.satisfactionRating)}
                            <span class="text-sm text-gray-600 ml-2">(${issue.satisfactionRating}/5)</span>
                        </div>
                    </div>
                    ` : ''}
                    
                    ${issue.issueDuration ? `
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <p class="text-xs text-gray-500">Issue Duration</p>
                            <p class="text-sm font-medium text-gray-800">${issue.issueDuration.replace('_', ' ')}</p>
                        </div>
                        <div>
                            <p class="text-xs text-gray-500">Affected Work</p>
                            <p class="text-sm font-medium text-gray-800">${issue.affectedWork === 'yes' ? 'Yes' : issue.affectedWork === 'somewhat' ? 'Somewhat' : 'No'}</p>
                        </div>
                    </div>
                    ` : ''}
                </div>
                
                <div class="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
                    <button onclick="closeFeedbackDetailModal()" class="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 font-bold hover:bg-gray-300">
                        Close
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('feedback-detail-modal');
    if (existingModal) existingModal.remove();
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalContent);
    lucide.createIcons();
}

function closeFeedbackDetailModal() {
    const modal = document.getElementById('feedback-detail-modal');
    if (modal) modal.remove();
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTIVITY LOGS SECTION (Super Admin Only)
// ═══════════════════════════════════════════════════════════════════════════════

function loadLogsSection() {
    const logs = getData(STORAGE_KEYS.ACTIVITY_LOGS) || [];
    const sorted = logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    const tbody = document.getElementById('logs-table-body');
    tbody.innerHTML = sorted.slice(0, 100).map(log => `
        <tr class="hover:bg-purple-50/50">
            <td class="px-6 py-3 text-sm text-gray-600">${formatTime(log.timestamp)}</td>
            <td class="px-6 py-3 text-sm font-semibold text-gray-800">${log.userName || 'System'}</td>
            <td class="px-6 py-3 text-sm">
                <span class="px-2 py-1 rounded-lg text-xs font-bold bg-purple-100 text-purple-700">
                    ${formatAction(log.action)}
                </span>
            </td>
            <td class="px-6 py-3 text-sm text-gray-600">${log.details || '-'}</td>
        </tr>
    `).join('');
    
    lucide.createIcons();
}

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

function getData(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function setData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    
    return date.toLocaleDateString();
}

function formatAction(action) {
    const actions = {
        'login': 'Login',
        'logout': 'Logout',
        'user_created': 'Created User',
        'user_updated': 'Updated User',
        'user_deleted': 'Deleted User',
        'user_approved': 'Approved User',
        'computer_created': 'Added Computer',
        'status_changed': 'Changed Status',
        'urgency_changed': 'Changed Urgency',
        'issue_reported': 'Reported Issue',
        'computer_upgraded': 'Computer Upgraded',
        'computer_removed': 'Computer Removed',
        'specs_updated': 'Specs Updated',
        'computer_deleted': 'Computer Deleted'
    };
    return actions[action] || action;
}

function logActivity(action, targetType, targetId, oldValue = null, newValue = null) {
    const logs = getData(STORAGE_KEYS.ACTIVITY_LOGS) || [];
    
    logs.push({
        id: generateId(),
        userId: currentUser?.id || 'system',
        userName: currentUser?.fullName || 'System',
        userRole: currentUser?.role || 'system',
        action,
        targetType,
        targetId,
        oldValue,
        newValue,
        timestamp: new Date().toISOString()
    });
    
    // Keep only last 500 logs
    if (logs.length > 500) {
        logs.shift();
    }
    
    setData(STORAGE_KEYS.ACTIVITY_LOGS, logs);
}

// ═══════════════════════════════════════════════════════════════════════════════
// MODAL UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    lucide.createIcons();
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Close modals on outside click
window.onclick = function(event) {
    if (event.target.classList.contains('fixed')) {
        event.target.classList.add('hidden');
        event.target.classList.remove('flex');
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// TOAST NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════════

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        warning: 'bg-amber-500',
        info: 'bg-blue-500'
    };
    
    const icons = {
        success: 'check-circle',
        error: 'x-circle',
        warning: 'alert-triangle',
        info: 'info'
    };
    
    toast.className = `${colors[type]} text-white px-6 py-3 rounded-xl shadow-lg font-semibold transform transition-all duration-300 translate-x-full flex items-center gap-2`;
    toast.innerHTML = `
        <i data-lucide="${icons[type]}" style="width: 18px; height: 18px;"></i>
        ${message}
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    requestAnimationFrame(() => {
        toast.classList.remove('translate-x-full');
    });
    
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

console.log('ACT Laboratory Maintenance System loaded successfully');

// ═══════════════════════════════════════════════════════════════════════════════
// ENHANCED ACTIVITY LOGS & RECENTLY DELETED FEATURES
// ═══════════════════════════════════════════════════════════════════════════════

// Add deleted items storage key
const DELETED_ITEMS_KEY = 'act_deleted_items';

/**
 * Switch between Activities and Recently Deleted tabs
 */
function switchLogTab(tab) {
    // Update tab buttons
    document.getElementById('log-tab-activities').classList.toggle('active', tab === 'activities');
    document.getElementById('log-tab-deleted').classList.toggle('active', tab === 'deleted');
    
    // Show/hide content
    document.getElementById('log-content-activities').classList.toggle('hidden', tab !== 'activities');
    document.getElementById('log-content-deleted').classList.toggle('hidden', tab !== 'deleted');
    
    // Load content if needed
    if (tab === 'activities') {
        loadLogsSection();
    } else {
        loadDeletedItemsSection();
    }
    
    lucide.createIcons();
}

/**
 * Load Dashboard Recent Activities with table format
 */
function loadDashboardData() {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const issues = getData(STORAGE_KEYS.ISSUES) || [];
    
    // Update stats
    document.getElementById('dash-total-computers').textContent = computers.length;
    document.getElementById('dash-operational').textContent = 
        computers.filter(c => ['okay_to_use', 'working'].includes(c.status)).length;
    document.getElementById('dash-needs-repair').textContent = 
        computers.filter(c => c.status === 'in_need_of_repair' || c.status === 'broken').length;
    document.getElementById('dash-pending-reports').textContent = 
        issues.filter(i => i.status === 'pending_review').length;
    
    // Load recent activities in table format
    const logs = getData(STORAGE_KEYS.ACTIVITY_LOGS) || [];
    const recentLogs = logs.slice(-10).reverse();
    
    const activityList = document.getElementById('recent-activity-list');
    if (recentLogs.length === 0) {
        activityList.innerHTML = `
            <tr>
                <td colspan="5" class="px-4 py-8 text-center text-gray-500">
                    <i data-lucide="activity" style="width: 32px; height: 32px; display: block; margin: 0 auto 8px; opacity: 0.4;"></i>
                    No recent activity
                </td>
            </tr>
        `;
    } else {
        activityList.innerHTML = recentLogs.map(log => renderActivityRow(log)).join('');
    }
    
    lucide.createIcons();
}

/**
 * Render an activity row for the table
 */
function renderActivityRow(log) {
    const actionColors = {
        'login': 'bg-green-100 text-green-700',
        'logout': 'bg-gray-100 text-gray-700',
        'user_created': 'bg-blue-100 text-blue-700',
        'user_updated': 'bg-amber-100 text-amber-700',
        'user_deleted': 'bg-red-100 text-red-700',
        'user_approved': 'bg-purple-100 text-purple-700',
        'computer_created': 'bg-blue-100 text-blue-700',
        'computer_deleted': 'bg-red-100 text-red-700',
        'status_changed': 'bg-orange-100 text-orange-700',
        'urgency_changed': 'bg-pink-100 text-pink-700',
        'issue_reported': 'bg-teal-100 text-teal-700',
        'item_restored': 'bg-emerald-100 text-emerald-700'
    };
    
    const itemName = getItemNameFromLog(log);
    
    return `
        <tr class="logs-table-row hover:bg-purple-50/30 soft-trans">
            <td class="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                ${formatDateTime(log.timestamp)}
            </td>
            <td class="px-4 py-3 text-sm font-medium text-gray-800">
                ${log.userName || 'System'}
            </td>
            <td class="px-4 py-3">
                <span class="px-2 py-1 rounded-lg text-xs font-bold ${actionColors[log.action] || 'bg-gray-100 text-gray-700'}">
                    ${formatAction(log.action)}
                </span>
            </td>
            <td class="px-4 py-3 text-sm text-gray-700">
                ${itemName}
            </td>
            <td class="px-4 py-3 text-center">
                <button onclick="viewActivityDetails('${log.id}')" class="action-btn view-btn soft-trans" title="View Details">
                    <i data-lucide="eye" style="width: 14px; height: 14px; display: inline; vertical-align: middle;"></i>
                    View
                </button>
            </td>
        </tr>
    `;
}

/**
 * Load Logs Section (full page)
 */
function loadLogsSection() {
    const logs = getData(STORAGE_KEYS.ACTIVITY_LOGS) || [];
    const sorted = logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    const tbody = document.getElementById('logs-table-body');
    if (sorted.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-12 text-center text-gray-500">
                    <i data-lucide="clipboard-list" style="width: 48px; height: 48px; display: block; margin: 0 auto 12px; opacity: 0.4;"></i>
                    <p class="font-semibold">No activity logs found</p>
                    <p class="text-sm text-gray-400 mt-1">Activity will appear here when users perform actions</p>
                </td>
            </tr>
        `;
    } else {
        tbody.innerHTML = sorted.slice(0, 100).map(log => renderActivityRow(log)).join('');
    }
    
    lucide.createIcons();
}

/**
 * View Activity Details in Modal
 */
function viewActivityDetails(logId) {
    const logs = getData(STORAGE_KEYS.ACTIVITY_LOGS) || [];
    const log = logs.find(l => l.id === logId);
    
    if (!log) {
        showToast('Activity log not found', 'error');
        return;
    }
    
    const content = document.getElementById('activity-detail-content');
    
    // Build change details
    let changesHtml = '';
    if (log.oldValue && log.newValue) {
        changesHtml = `
            <div class="activity-detail-item">
                <span class="label">Changes:</span>
                <div class="flex-1 space-y-2">
                    ${Object.entries(log.newValue).map(([key, value]) => {
                        const oldVal = log.oldValue?.[key];
                        return oldVal !== value ? `
                            <div class="text-sm">
                                <span class="text-gray-500">${key}:</span>
                                <span class="line-through text-red-500 ml-2">${oldVal || 'none'}</span>
                                <i data-lucide="arrow-right" style="width: 14px; height: 14px; display: inline; vertical-align: middle; margin: 0 8px;" class="text-gray-400"></i>
                                <span class="text-green-600 font-medium">${value || 'none'}</span>
                            </div>
                        ` : '';
                    }).join('')}
                </div>
            </div>
        `;
    }
    
    content.innerHTML = `
        <div class="activity-detail-item">
            <span class="label">Action:</span>
            <span class="value">${formatAction(log.action)}</span>
        </div>
        
        <div class="activity-detail-item">
            <span class="label">Item Type:</span>
            <span class="value capitalize">${log.targetType}</span>
        </div>
        
        <div class="activity-detail-item">
            <span class="label">Item ID:</span>
            <span class="value font-mono text-xs">${log.targetId}</span>
        </div>
        
        <div class="activity-detail-item">
            <span class="label">Performed By:</span>
            <span class="value">${log.userName} (${log.userRole})</span>
        </div>
        
        <div class="activity-detail-item">
            <span class="label">Timestamp:</span>
            <span class="value">${formatDateTimeFull(log.timestamp)}</span>
        </div>
        
        ${changesHtml}
        
        ${log.details ? `
            <div class="activity-detail-item">
                <span class="label">Additional Info:</span>
                <span class="value">${JSON.stringify(log.details)}</span>
            </div>
        ` : ''}
    `;
    
    showModal('activity-view-modal');
    lucide.createIcons();
}

/**
 * Load Recently Deleted Items Section
 */
function loadDeletedItemsSection() {
    const deletedItems = getData(DELETED_ITEMS_KEY) || [];
    const tbody = document.getElementById('deleted-items-table-body');
    const emptyState = document.getElementById('deleted-empty-state');
    const emptyTrashBtn = document.getElementById('btn-empty-trash');
    const badge = document.getElementById('deleted-count-badge');
    
    // Update badge
    badge.textContent = deletedItems.length;
    badge.classList.toggle('hidden', deletedItems.length === 0);
    
    if (deletedItems.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
        emptyTrashBtn.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        emptyTrashBtn.classList.remove('hidden');
        
        tbody.innerHTML = deletedItems.map(item => `
            <tr class="deleted-item-row bg-white">
                <td class="px-6 py-4 text-sm text-[#003087] whitespace-nowrap">
                    ${formatDateTime(item.deletedAt)}
                </td>
                <td class="px-6 py-4">
                    <span class="px-2 py-1 rounded-lg text-xs font-bold ${item.type === 'computer' ? 'bg-[#003087] text-[#FFED00]' : 'bg-[#FFED00] text-[#003087]'}">
                        ${item.type === 'computer' ? '💻 Computer' : '👤 User'}
                    </span>
                </td>
                <td class="px-6 py-4 text-sm font-medium text-[#003087]">
                    ${item.type === 'computer' 
                        ? `${item.data.labName} - Computer #${item.data.computerNumber}` 
                        : item.data.fullName}
                </td>
                <td class="px-6 py-4 text-sm text-[#003087]">
                    ${item.deletedBy}
                </td>
                <td class="px-6 py-4 text-center">
                    <button onclick="initiateRestore('${item.id}')" class="px-3 py-1.5 rounded-lg text-sm font-bold text-[#003087] border-2 border-[#003087] hover:bg-[#FFED00] soft-trans" style="background: linear-gradient(135deg, #FFED00, #FFCC00);" title="Restore Item">
                        <i data-lucide="rotate-ccw" style="width: 14px; height: 14px; display: inline; vertical-align: middle;"></i>
                        Restore
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    lucide.createIcons();
}

/**
 * Initiate Restore Process - Check for duplicates
 */
function initiateRestore(deletedItemId) {
    const deletedItems = getData(DELETED_ITEMS_KEY) || [];
    const item = deletedItems.find(i => i.id === deletedItemId);
    
    if (!item) {
        showToast('Item not found in deleted items', 'error');
        return;
    }
    
    // Store for later use
    document.getElementById('restore-item-id').value = deletedItemId;
    document.getElementById('restore-item-type').value = item.type;
    
    // Reset default action
    document.getElementById('restore-action-default').checked = true;
    
    // Check for duplicates
    let duplicateExists = false;
    let duplicateInfo = '';
    
    if (item.type === 'computer') {
        const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
        const existing = computers.find(c => 
            c.labId === item.data.labId && c.computerNumber === item.data.computerNumber
        );
        if (existing) {
            duplicateExists = true;
            duplicateInfo = `${existing.labName} - Computer #${existing.computerNumber}`;
        }
    } else if (item.type === 'user') {
        const users = getData(STORAGE_KEYS.USERS) || [];
        const existing = users.find(u => u.username === item.data.username);
        if (existing) {
            duplicateExists = true;
            duplicateInfo = existing.fullName;
        }
    }
    
    // Update modal content
    const itemName = item.type === 'computer' 
        ? `${item.data.labName} - Computer #${item.data.computerNumber}`
        : item.data.fullName;
    
    document.getElementById('restore-item-name').textContent = itemName;
    
    // Show appropriate content
    document.getElementById('restore-normal-content').classList.toggle('hidden', duplicateExists);
    document.getElementById('restore-duplicate-warning').classList.toggle('hidden', !duplicateExists);
    
    // Reset radio buttons - only if duplicate section is visible
    if (duplicateExists) {
        const radios = document.querySelectorAll('input[name="restore-action"]');
        radios.forEach(r => r.checked = r.value === 'cancel');
    } else {
        // Ensure restore is selected for normal flow
        document.getElementById('restore-action-default').checked = true;
    }
    
    // Hide rename field initially
    document.getElementById('restore-rename-field').classList.add('hidden');
    document.getElementById('restore-new-name').value = '';
    
    // Add change listener for rename option
    const radios = document.querySelectorAll('input[name="restore-action"]');
    radios.forEach(radio => {
        radio.onchange = function() {
            const showRename = this.value === 'rename';
            document.getElementById('restore-rename-field').classList.toggle('hidden', !showRename);
            if (showRename) {
                const defaultName = item.type === 'computer' 
                    ? item.data.computerNumber + '_restored'
                    : item.data.username + '_restored';
                document.getElementById('restore-new-name').value = defaultName;
                document.getElementById('restore-new-name').placeholder = item.type === 'computer' 
                    ? 'New computer number' : 'New username';
            }
        };
    });
    
    showModal('restore-modal');
    lucide.createIcons();
}

/**
 * Confirm Restore Action
 */
function confirmRestore() {
    const itemId = document.getElementById('restore-item-id').value;
    const itemType = document.getElementById('restore-item-type').value;
    
    // Check visible radio buttons first, fall back to default
    const actionRadio = document.querySelector('input[name="restore-action"]:checked');
    const defaultRadio = document.getElementById('restore-action-default');
    const action = actionRadio?.value || defaultRadio?.value || 'restore';
    
    const newName = document.getElementById('restore-new-name').value.trim();
    
    if (action === 'cancel') {
        closeModal('restore-modal');
        return;
    }
    
    const deletedItems = getData(DELETED_ITEMS_KEY) || [];
    const itemIndex = deletedItems.findIndex(i => i.id === itemId);
    
    if (itemIndex === -1) {
        showToast('Item not found', 'error');
        return;
    }
    
    const item = deletedItems[itemIndex];
    
    if (action === 'overwrite') {
        // Remove existing item first
        if (itemType === 'computer') {
            const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
            const filtered = computers.filter(c => !(c.labId === item.data.labId && c.computerNumber === item.data.computerNumber));
            setData(STORAGE_KEYS.COMPUTERS, filtered);
        } else if (itemType === 'user') {
            const users = getData(STORAGE_KEYS.USERS) || [];
            const filtered = users.filter(u => u.username !== item.data.username);
            setData(STORAGE_KEYS.USERS, filtered);
        }
    } else if (action === 'rename') {
        // Apply new name/number
        if (itemType === 'computer') {
            const newNumber = parseInt(newName);
            if (isNaN(newNumber) || newNumber < 1) {
                showToast('Please enter a valid computer number', 'error');
                return;
            }
            item.data.computerNumber = newNumber;
        } else {
            item.data.username = newName;
        }
    }
    
    // Restore the item
    if (itemType === 'computer') {
        const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
        item.data.restoredAt = new Date().toISOString();
        item.data.restoredFromDeleted = true;
        computers.push(item.data);
        setData(STORAGE_KEYS.COMPUTERS, computers);
    } else if (itemType === 'user') {
        const users = getData(STORAGE_KEYS.USERS) || [];
        item.data.restoredAt = new Date().toISOString();
        item.data.restoredFromDeleted = true;
        users.push(item.data);
        setData(STORAGE_KEYS.USERS, users);
    }
    
    // Remove from deleted items
    deletedItems.splice(itemIndex, 1);
    setData(DELETED_ITEMS_KEY, deletedItems);
    
    // Log the restoration
    logActivity('item_restored', itemType, item.data.id, null, { 
        action: action === 'overwrite' ? 'overwrote existing' : action === 'rename' ? 'restored with new name' : 'simple restore',
        originalDeletedAt: item.deletedAt
    });
    
    closeModal('restore-modal');
    
    // Force immediate refresh across all sections
    forceGlobalRefresh();
    
    showToast(`${itemType === 'computer' ? 'Computer' : 'User'} restored successfully`, 'success');
}

/**
 * Empty Trash - Permanently delete all items
 */
function emptyTrash() {
    const deletedItems = getData(DELETED_ITEMS_KEY) || [];
    
    if (deletedItems.length === 0) {
        showToast('Trash is already empty', 'info');
        return;
    }
    
    showValidationPanel({
        title: 'Empty Trash?',
        message: `Permanently delete ${deletedItems.length} item(s) from Recently Deleted?`,
        itemName: `${deletedItems.length} deleted item(s)`,
        warnings: [
            'This action cannot be undone',
            'All deleted items will be permanently lost',
            'This action is logged for audit purposes'
        ],
        dangerLevel: 'high',
        confirmText: 'Empty Trash',
        cancelText: 'Cancel',
        confirmClass: 'bg-red-600 hover:bg-red-700',
        onConfirm: () => {
            // Clear deleted items
            localStorage.removeItem(DELETED_ITEMS_KEY);
            
            logActivity('trash_emptied', 'system', 'all', null, { count: deletedItems.length });
            
            // Force immediate global refresh
            forceGlobalRefresh();
            
            showToast('Trash emptied successfully', 'success');
        }
    });
}

/**
 * Get Item Name from Log
 */
function getItemNameFromLog(log) {
    if (log.targetType === 'computer') {
        if (log.newValue && log.newValue.computerNumber) {
            return `Computer #${log.newValue.computerNumber}`;
        }
        if (log.oldValue && log.oldValue.computerNumber) {
            return `Computer #${log.oldValue.computerNumber}`;
        }
        if (log.details && log.details.number) {
            return `Computer #${log.details.number}`;
        }
        return 'Computer';
    }
    
    if (log.targetType === 'user') {
        if (log.newValue && log.newValue.fullName) {
            return log.newValue.fullName;
        }
        if (log.oldValue && log.oldValue.fullName) {
            return log.oldValue.fullName;
        }
        if (log.details && log.details.fullName) {
            return log.details.fullName;
        }
        return 'User';
    }
    
    return log.targetType;
}

/**
 * Format Date/Time helpers
 */
function formatDateTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function formatDateTimeFull(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// Override the original delete functions
window.deleteComputerOriginal = window.deleteComputer;
window.deleteUserOriginal = window.deleteUser;

// Replace deleteComputer function with validation panel and soft delete
function deleteComputer(computerId) {
    const computers = getData(STORAGE_KEYS.COMPUTERS) || [];
    const computer = computers.find(c => c.id === computerId);
    
    if (!computer) return;
    
    showValidationPanel({
        title: 'Delete Computer?',
        message: 'This computer will be moved to Recently Deleted. You can restore it later if needed.',
        itemName: `${computer.labName} - Computer #${computer.computerNumber}`,
        warnings: [
            'Computer will be removed from active inventory',
            'Item can be restored from Recently Deleted',
            'This action is logged for audit purposes'
        ],
        dangerLevel: 'medium',
        confirmText: 'Delete',
        cancelText: 'Cancel',
        confirmClass: 'bg-red-600 hover:bg-red-700',
        onConfirm: () => {
            // Add to deleted items (soft delete)
            const deletedItems = getData(DELETED_ITEMS_KEY) || [];
            deletedItems.push({
                id: generateId(),
                type: 'computer',
                data: computer,
                deletedAt: new Date().toISOString(),
                deletedBy: currentUser?.fullName || 'Unknown'
            });
            setData(DELETED_ITEMS_KEY, deletedItems);
            
            // Remove from active computers
            const filtered = computers.filter(c => c.id !== computerId);
            setData(STORAGE_KEYS.COMPUTERS, filtered);
            
            // Log activity
            logActivity('computer_deleted', 'computer', computerId, 
                { computerNumber: computer.computerNumber, labName: computer.labName }, 
                null
            );
            
            // Reset and refresh
            resetPanelState('computers');
            
            // Force immediate global refresh
            forceGlobalRefresh();
            
            showToast('Computer moved to Recently Deleted', 'success');
        }
    });
}

// Update deleteUser to use validation panel and soft delete
function deleteUser(userId) {
    const users = getData(STORAGE_KEYS.USERS) || [];
    const user = users.find(u => u.id === userId);
    
    if (!user) return;
    
    if (user.id === currentUser.id) {
        showToast('Cannot delete yourself', 'error');
        return;
    }
    
    if (user.role === 'super_admin') {
        const superCount = users.filter(u => u.role === 'super_admin').length;
        if (superCount <= 1) {
            showToast('Cannot delete the last Super Admin', 'error');
            return;
        }
    }
    
    showValidationPanel({
        title: 'Delete User?',
        message: 'This user will be moved to Recently Deleted. You can restore them later if needed.',
        itemName: `${user.fullName} (${user.role})`,
        warnings: [
            'User will lose all access to the system',
            'User can be restored from Recently Deleted',
            'This action is logged for audit purposes'
        ],
        dangerLevel: 'high',
        confirmText: 'Delete',
        cancelText: 'Cancel',
        confirmClass: 'bg-red-600 hover:bg-red-700',
        onConfirm: () => {
            // Add to deleted items (soft delete)
            const deletedItems = getData(DELETED_ITEMS_KEY) || [];
            deletedItems.push({
                id: generateId(),
                type: 'user',
                data: user,
                deletedAt: new Date().toISOString(),
                deletedBy: currentUser?.fullName || 'Unknown'
            });
            setData(DELETED_ITEMS_KEY, deletedItems);
            
            // Remove from active users
            const filtered = users.filter(u => u.id !== userId);
            setData(STORAGE_KEYS.USERS, filtered);
            
            // Log activity
            logActivity('user_deleted', 'user', userId, { fullName: user.fullName }, null);
            
            // Reset and refresh
            resetPanelState('users');
            
            // Force immediate global refresh
            forceGlobalRefresh();
            
            showToast('User moved to Recently Deleted', 'success');
        }
    });
}
