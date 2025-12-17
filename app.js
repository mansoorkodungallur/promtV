class HabitTracker {
    constructor() {
        this.habits = [];
        this.editingHabitId = null;
        this.confirmCallback = null;
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.updateUI();
        this.startClock();
        this.checkAndResetDailyProgress();
    }

    loadFromStorage() {
        const stored = localStorage.getItem('habitTrackerData');
        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.habits = data.habits || [];
                this.migrateData();
            } catch (e) {
                console.error('Error loading data:', e);
                this.habits = [];
            }
        }
    }

    saveToStorage() {
        const data = {
            habits: this.habits,
            version: '1.0'
        };
        localStorage.setItem('habitTrackerData', JSON.stringify(data));
    }

    migrateData() {
        this.habits = this.habits.map(habit => {
            if (!habit.completionHistory) {
                habit.completionHistory = [];
            }
            if (!habit.lastCompleted) {
                habit.lastCompleted = null;
            }
            if (!habit.createdAt) {
                habit.createdAt = new Date().toISOString();
            }
            return habit;
        });
    }

    checkAndResetDailyProgress() {
        const today = this.getDateString(new Date());
        let needsUpdate = false;

        this.habits.forEach(habit => {
            if (habit.completedToday && habit.lastCompleted !== today) {
                habit.completedToday = false;
                needsUpdate = true;
            }
        });

        if (needsUpdate) {
            this.saveToStorage();
            this.updateUI();
        }

        setInterval(() => {
            this.checkAndResetDailyProgress();
        }, 60000);
    }

    setupEventListeners() {
        document.getElementById('addBtn').addEventListener('click', () => this.openAddModal());
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('habitForm').addEventListener('submit', (e) => this.handleSubmit(e));
        
        document.getElementById('habitFrequency').addEventListener('change', (e) => {
            const customGroup = document.getElementById('customFrequencyGroup');
            customGroup.style.display = e.target.value === 'custom' ? 'block' : 'none';
        });

        document.getElementById('habitModal').addEventListener('click', (e) => {
            if (e.target.id === 'habitModal') {
                this.closeModal();
            }
        });

        document.getElementById('confirmModal').addEventListener('click', (e) => {
            if (e.target.id === 'confirmModal') {
                this.closeConfirmModal();
            }
        });

        document.getElementById('confirmCancel').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        document.getElementById('confirmOk').addEventListener('click', () => {
            if (this.confirmCallback) {
                this.confirmCallback();
                this.confirmCallback = null;
            }
            this.closeConfirmModal();
        });

        document.getElementById('homeBtn').addEventListener('click', () => {
            this.setActiveNav('home');
        });

        document.getElementById('statsBtn').addEventListener('click', () => {
            this.setActiveNav('stats');
        });
    }

    setActiveNav(view) {
        document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });
    }

    startClock() {
        const updateClock = () => {
            const now = new Date();
            
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            document.getElementById('clock').textContent = `${hours}:${minutes}:${seconds}`;
            
            const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                          'July', 'August', 'September', 'October', 'November', 'December'];
            
            const dayName = days[now.getDay()];
            const monthName = months[now.getMonth()];
            const day = now.getDate();
            const year = now.getFullYear();
            
            document.getElementById('date').textContent = `${dayName}, ${monthName} ${day}, ${year}`;
        };
        
        updateClock();
        setInterval(updateClock, 1000);
    }

    openAddModal() {
        this.editingHabitId = null;
        document.getElementById('modalTitle').textContent = 'Add New Habit';
        document.getElementById('submitBtn').textContent = 'Add Habit';
        document.getElementById('habitForm').reset();
        document.getElementById('customFrequencyGroup').style.display = 'none';
        document.getElementById('habitModal').classList.add('show');
    }

    openEditModal(habitId) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;

        this.editingHabitId = habitId;
        document.getElementById('modalTitle').textContent = 'Edit Habit';
        document.getElementById('submitBtn').textContent = 'Save Changes';
        document.getElementById('habitId').value = habitId;
        document.getElementById('habitName').value = habit.name;
        document.getElementById('habitDescription').value = habit.description || '';
        document.getElementById('habitFrequency').value = habit.frequency;
        
        if (habit.frequency === 'custom') {
            document.getElementById('customFrequencyGroup').style.display = 'block';
            document.getElementById('customFrequencyDays').value = habit.customDays || '';
        }
        
        document.getElementById('habitModal').classList.add('show');
    }

    closeModal() {
        document.getElementById('habitModal').classList.remove('show');
        this.editingHabitId = null;
    }

    showConfirmDialog(title, message, callback) {
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        this.confirmCallback = callback;
        document.getElementById('confirmModal').classList.add('show');
    }

    closeConfirmModal() {
        document.getElementById('confirmModal').classList.remove('show');
        this.confirmCallback = null;
    }

    handleSubmit(e) {
        e.preventDefault();
        
        const name = document.getElementById('habitName').value.trim();
        const description = document.getElementById('habitDescription').value.trim();
        const frequency = document.getElementById('habitFrequency').value;
        const customDays = frequency === 'custom' 
            ? parseInt(document.getElementById('customFrequencyDays').value) || 1
            : null;

        if (!name) return;

        if (this.editingHabitId) {
            const habit = this.habits.find(h => h.id === this.editingHabitId);
            if (habit) {
                habit.name = name;
                habit.description = description;
                habit.frequency = frequency;
                habit.customDays = customDays;
            }
        } else {
            const habit = {
                id: this.generateId(),
                name,
                description,
                frequency,
                customDays,
                streak: 0,
                completedToday: false,
                lastCompleted: null,
                completionHistory: [],
                createdAt: new Date().toISOString()
            };
            this.habits.push(habit);
        }

        this.saveToStorage();
        this.updateUI();
        this.closeModal();
    }

    generateId() {
        return 'habit_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    deleteHabit(habitId) {
        this.showConfirmDialog(
            'Delete Habit',
            'Are you sure you want to delete this habit? This action cannot be undone.',
            () => {
                this.habits = this.habits.filter(h => h.id !== habitId);
                this.saveToStorage();
                this.updateUI();
            }
        );
    }

    resetStreak(habitId) {
        this.showConfirmDialog(
            'Reset Streak',
            'Are you sure you want to reset the streak for this habit?',
            () => {
                const habit = this.habits.find(h => h.id === habitId);
                if (habit) {
                    habit.streak = 0;
                    habit.completedToday = false;
                    habit.lastCompleted = null;
                    this.saveToStorage();
                    this.updateUI();
                }
            }
        );
    }

    toggleComplete(habitId) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;

        const today = this.getDateString(new Date());
        
        if (habit.completedToday) {
            habit.completedToday = false;
            habit.streak = Math.max(0, habit.streak - 1);
            habit.completionHistory = habit.completionHistory.filter(date => date !== today);
            habit.lastCompleted = habit.completionHistory[habit.completionHistory.length - 1] || null;
        } else {
            habit.completedToday = true;
            habit.lastCompleted = today;
            
            if (!habit.completionHistory.includes(today)) {
                habit.completionHistory.push(today);
            }
            
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = this.getDateString(yesterday);
            
            if (habit.lastCompleted === yesterdayStr || habit.streak === 0) {
                habit.streak += 1;
            } else {
                habit.streak = 1;
            }
        }

        this.saveToStorage();
        this.updateUI();
    }

    getDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    updateUI() {
        this.updateSummary();
        this.renderHabits();
    }

    updateSummary() {
        const total = this.habits.length;
        const completed = this.habits.filter(h => h.completedToday).length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        const bestStreak = total > 0 ? Math.max(...this.habits.map(h => h.streak)) : 0;

        document.getElementById('totalHabits').textContent = total;
        document.getElementById('completedToday').textContent = completed;
        document.getElementById('completionPercentage').textContent = percentage + '%';
        document.getElementById('bestStreak').textContent = bestStreak;
    }

    renderHabits() {
        const habitsList = document.getElementById('habitsList');
        const emptyState = document.getElementById('emptyState');

        if (this.habits.length === 0) {
            habitsList.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        
        habitsList.innerHTML = this.habits.map(habit => `
            <div class="habit-card ${habit.completedToday ? 'completed' : ''}" data-id="${habit.id}">
                <div class="habit-header">
                    <div class="habit-info">
                        <div class="habit-name">${this.escapeHtml(habit.name)}</div>
                        ${habit.description ? `<div class="habit-description">${this.escapeHtml(habit.description)}</div>` : ''}
                        <span class="habit-frequency">${this.getFrequencyText(habit)}</span>
                    </div>
                    <div class="habit-actions">
                        <button class="icon-btn edit-btn" data-id="${habit.id}" title="Edit">✏️</button>
                        <button class="icon-btn reset-btn" data-id="${habit.id}" title="Reset Streak">🔄</button>
                        <button class="icon-btn delete-btn" data-id="${habit.id}" title="Delete">🗑️</button>
                    </div>
                </div>
                <div class="habit-footer">
                    <div class="streak-display">
                        <div class="streak-icon">🔥</div>
                        <div class="streak-info">
                            <div class="streak-number">${habit.streak}</div>
                            <div class="streak-label">day streak</div>
                        </div>
                    </div>
                    <button class="complete-btn ${habit.completedToday ? 'completed' : ''}" data-id="${habit.id}">
                        ${habit.completedToday ? '✓ Completed' : 'Mark Complete'}
                    </button>
                </div>
            </div>
        `).join('');

        habitsList.querySelectorAll('.complete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleComplete(btn.dataset.id);
            });
        });

        habitsList.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.openEditModal(btn.dataset.id);
            });
        });

        habitsList.querySelectorAll('.reset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.resetStreak(btn.dataset.id);
            });
        });

        habitsList.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteHabit(btn.dataset.id);
            });
        });
    }

    getFrequencyText(habit) {
        if (habit.frequency === 'custom' && habit.customDays) {
            return `Every ${habit.customDays} day${habit.customDays > 1 ? 's' : ''}`;
        }
        return habit.frequency;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new HabitTracker();
});
