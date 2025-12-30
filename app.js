// State Management
let state = {
    habits: [],
    completions: {},
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth(),
    currentView: 'month',
    selectedColor: '#F4C7AB',
    savedNotes: [],
    tasks: []
};

// Charts
let habitsPieChart = null;
let weeklyBarChart = null;
let performanceChart = null;
let streaksChart = null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    initializeColorPicker();
    render();
    renderCharts();
    loadNotes();
    renderTasks();
});

// LocalStorage
function saveToLocalStorage() {
    localStorage.setItem('habitTrackerState', JSON.stringify({
        habits: state.habits,
        completions: state.completions,
        savedNotes: state.savedNotes,
        tasks: state.tasks
    }));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('habitTrackerState');
    if (saved) {
        const data = JSON.parse(saved);
        state.habits = data.habits || [];
        state.completions = data.completions || {};
        state.savedNotes = data.savedNotes || [];
        state.tasks = data.tasks || [];
    }
}

// Color Picker
function initializeColorPicker() {
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(option => {
        option.addEventListener('click', () => {
            colorOptions.forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');
            state.selectedColor = option.dataset.color;
        });
    });
    // Select first color by default
    if (colorOptions.length > 0) {
        colorOptions[0].classList.add('selected');
    }
}

// Modal Functions
function openAddHabitModal() {
    document.getElementById('addHabitModal').classList.add('active');
    document.getElementById('newHabitName').focus();
}

function closeAddHabitModal() {
    document.getElementById('addHabitModal').classList.remove('active');
    document.getElementById('newHabitName').value = '';
    document.getElementById('newHabitGoal').value = '30';
}

function saveNewHabit() {
    const name = document.getElementById('newHabitName').value.trim();
    const goal = parseInt(document.getElementById('newHabitGoal').value);
    
    if (!name) {
        alert('Please enter a habit name');
        return;
    }
    
    if (state.habits.find(h => h.name.toLowerCase() === name.toLowerCase())) {
        alert('A habit with this name already exists');
        return;
    }
    
    const habit = {
        id: Date.now().toString(),
        name: name,
        goal: goal,
        color: state.selectedColor,
        createdDate: new Date().toISOString()
    };
    
    state.habits.push(habit);
    saveToLocalStorage();
    closeAddHabitModal();
    render();
}

// Delete Habit
function deleteHabit(habitId) {
    if (confirm('Are you sure you want to delete this habit? All tracking data will be lost.')) {
        state.habits = state.habits.filter(h => h.id !== habitId);
        
        // Remove all completions for this habit
        Object.keys(state.completions).forEach(dateKey => {
            if (state.completions[dateKey][habitId]) {
                delete state.completions[dateKey][habitId];
            }
        });
        
        saveToLocalStorage();
        render();
    }
}

// Navigation
function switchView(view) {
    state.currentView = view;
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.view === view) {
            btn.classList.add('active');
        }
    });
    render();
}

function navigatePeriod(direction) {
    if (state.currentView === 'month') {
        state.currentMonth += direction;
        if (state.currentMonth > 11) {
            state.currentMonth = 0;
            state.currentYear++;
        } else if (state.currentMonth < 0) {
            state.currentMonth = 11;
            state.currentYear--;
        }
    } else {
        state.currentYear += direction;
    }
    render();
}

function goToToday() {
    state.currentYear = new Date().getFullYear();
    state.currentMonth = new Date().getMonth();
    render();
}

// Dark Mode
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    document.querySelector('.dark-mode-toggle').textContent = isDark ? '☀️' : '🌙';
}

// Load dark mode preference
if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
    const toggleBtn = document.querySelector('.dark-mode-toggle');
    if (toggleBtn) toggleBtn.textContent = '☀️';
}

// Toggle Completion
function toggleCompletion(habitId, date) {
    const dateKey = formatDateKey(date);
    
    if (!state.completions[dateKey]) {
        state.completions[dateKey] = {};
    }
    
    state.completions[dateKey][habitId] = !state.completions[dateKey][habitId];
    
    saveToLocalStorage();
    render();
}

// Check if completed
function isCompleted(habitId, date) {
    const dateKey = formatDateKey(date);
    return state.completions[dateKey] && state.completions[dateKey][habitId];
}

// Date Utilities
function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function getMonthName(month) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month];
}

function getDayName(dayIndex) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[dayIndex];
}

function isToday(date) {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}

// Get dates for current view
function getDatesForCurrentView() {
    const dates = [];
    
    if (state.currentView === 'month') {
        const daysInMonth = getDaysInMonth(state.currentYear, state.currentMonth);
        for (let day = 1; day <= daysInMonth; day++) {
            dates.push(new Date(state.currentYear, state.currentMonth, day));
        }
    } else {
        // Year view - all 365 days
        for (let month = 0; month < 12; month++) {
            const daysInMonth = getDaysInMonth(state.currentYear, month);
            for (let day = 1; day <= daysInMonth; day++) {
                dates.push(new Date(state.currentYear, month, day));
            }
        }
    }
    
    return dates;
}

// Group dates by weeks
function groupByWeeks(dates) {
    const weeks = [];
    let currentWeek = [];
    
    dates.forEach((date, index) => {
        currentWeek.push(date);
        
        // End of week (Saturday) or last day
        if (date.getDay() === 6 || index === dates.length - 1) {
            weeks.push([...currentWeek]);
            currentWeek = [];
        }
    });
    
    return weeks;
}

// Calculate Statistics
function getCompletionCount(habitId, dates) {
    return dates.filter(date => isCompleted(habitId, date)).length;
}

function getTotalCompletionsForDate(date) {
    return state.habits.filter(habit => isCompleted(habit.id, date)).length;
}

// Main Render Function
function render() {
    renderPeriodTitle();
    renderOverview();
    renderTracker();
    renderCharts();
}

// Render Period Title
function renderPeriodTitle() {
    const titleEl = document.getElementById('currentPeriod');
    if (state.currentView === 'month') {
        titleEl.textContent = `${getMonthName(state.currentMonth)} ${state.currentYear}`;
    } else {
        titleEl.textContent = `${state.currentYear}`;
    }
}

// Render Overview
function renderOverview() {
    const container = document.getElementById('overviewGrid');
    const dates = getDatesForCurrentView();
    const weeks = groupByWeeks(dates);
    
    let html = '';
    
    weeks.forEach((weekDates, weekIndex) => {
        // Calculate week stats
        let completed = 0;
        let total = 0;
        const totalHabits = state.habits.length;
        
        weekDates.forEach(date => {
            const dayCompletions = getTotalCompletionsForDate(date);
            completed += dayCompletions;
            total += totalHabits;
        });
        
        const goal = totalHabits * weekDates.length;
        const left = Math.max(0, goal - completed);
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        html += `
            <div class="week-overview">
                <div class="week-title">Week ${weekIndex + 1}</div>
                <div class="week-days">
                    ${weekDates.map(date => `
                        <div class="day-label">${getDayName(date.getDay())}</div>
                    `).join('')}
                </div>
                <div class="week-chart">
                    ${weekDates.map(date => {
                        const dayCompletions = getTotalCompletionsForDate(date);
                        const maxHeight = 50;
                        const height = totalHabits > 0 ? (dayCompletions / totalHabits) * maxHeight : 0;
                        const todayClass = isToday(date) ? 'today' : '';
                        return `<div class="day-bar ${todayClass}" style="height: ${height}px"></div>`;
                    }).join('')}
                </div>
                <div class="week-stats">
                    <span>Completed: ${completed}</span>
                    <span>Goal: ${goal}</span>
                    <span>Left: ${left}</span>
                </div>
                <div class="week-progress">${percentage}%</div>
            </div>
        `;
    });
    
    if (state.habits.length === 0) {
        html = '<div class="empty-state"><h3>No habits yet</h3><p>Click "Add Habit" to get started</p></div>';
    }
    
    container.innerHTML = html;
}

// Render Tracker
function renderTracker() {
    renderHabitsTable();
    renderCalendarGrid();
    renderProgressPanel();
}

// Render Habits Table
function renderHabitsTable() {
    const tbody = document.getElementById('habitsTableBody');
    
    if (state.habits.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="2" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <h3>No habits added</h3>
                        <p>Click "+ Add Habit" to create your first habit</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = state.habits.map(habit => `
        <tr>
            <td>
                <div class="habit-cell">
                    <div class="habit-color-badge" style="background: ${habit.color}"></div>
                    <span class="habit-name-text">${habit.name}</span>
                    <button class="delete-habit-btn habit-actions" onclick="deleteHabit('${habit.id}')" title="Delete habit">×</button>
                </div>
            </td>
            <td style="text-align: center; font-weight: 600;">${habit.goal}</td>
        </tr>
    `).join('');
}

// Render Calendar Grid
function renderCalendarGrid() {
    const container = document.getElementById('calendarGridContainer');
    const dates = getDatesForCurrentView();
    
    if (state.habits.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>Add habits to start tracking</p></div>';
        return;
    }
    
    let html = '<table class="calendar-grid">';
    
    // Header row with days
    html += '<thead><tr>';
    html += '<th class="habit-name-header">Habit Name</th>';
    dates.forEach(date => {
        const todayClass = isToday(date) ? 'today' : '';
        html += `
            <th class="day-header ${todayClass}">
                <span class="day-name">${getDayName(date.getDay())}</span>
                <span class="day-number">${date.getDate()}</span>
            </th>
        `;
    });
    html += '</tr></thead>';
    
    // Body rows with habits
    html += '<tbody>';
    state.habits.forEach(habit => {
        html += '<tr class="habit-row">';
        html += `
            <td class="habit-name-cell">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <div class="habit-color-badge" style="background: ${habit.color}; width: 12px; height: 12px; border-radius: 3px;"></div>
                    <span>${habit.name}</span>
                </div>
            </td>
        `;
        dates.forEach(date => {
            const completed = isCompleted(habit.id, date);
            const todayClass = isToday(date) ? 'today' : '';
            html += `
                <td class="checkbox-cell ${todayClass}" onclick="toggleCompletion('${habit.id}', new Date('${date.toISOString()}'))" title="Click to mark ${habit.name} on ${date.toLocaleDateString()}">
                    <div class="habit-checkbox ${completed ? 'checked' : ''}"></div>
                </td>
            `;
        });
        html += '</tr>';
    });
    html += '</tbody>';
    html += '</table>';
    
    container.innerHTML = html;
}

// Render Progress Panel
function renderProgressPanel() {
    const container = document.getElementById('progressPanel');
    const dates = getDatesForCurrentView();
    
    if (state.habits.length === 0) {
        container.innerHTML = `
            <div class="progress-header"><h4>Progress</h4></div>
            <div class="empty-state"><p>No data</p></div>
        `;
        return;
    }
    
    let html = '<div class="progress-header"><h4>Progress</h4></div>';
    
    state.habits.forEach(habit => {
        const completed = getCompletionCount(habit.id, dates);
        const goal = habit.goal;
        const left = Math.max(0, goal - completed);
        const percentage = goal > 0 ? Math.round((completed / goal) * 100) : 0;
        
        html += `
            <div class="progress-item">
                <div class="progress-item-header">
                    <div class="progress-count">${completed} / ${goal}</div>
                    <div class="progress-percentage">${percentage}%</div>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar-fill" style="width: ${Math.min(percentage, 100)}%; background: ${habit.color}"></div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Close modal on Escape
    if (e.key === 'Escape') {
        closeAddHabitModal();
    }
    
    // Save on Enter in modal
    const modal = document.getElementById('addHabitModal');
    if (e.key === 'Enter' && modal && modal.classList.contains('active')) {
        saveNewHabit();
    }
    
    // Add task on Enter in task input
    const taskInput = document.getElementById('newTaskInput');
    if (e.key === 'Enter' && document.activeElement === taskInput) {
        addQuickTask();
    }
});

// ===== CHARTS FUNCTIONS =====

function renderCharts() {
    if (state.habits.length === 0) {
        clearAllCharts();
        return;
    }
    
    renderHabitsPieChart();
    renderWeeklyBarChart();
    renderPerformanceChart();
    renderStreaksChart();
}

function clearAllCharts() {
    if (habitsPieChart) habitsPieChart.destroy();
    if (weeklyBarChart) weeklyBarChart.destroy();
    if (performanceChart) performanceChart.destroy();
    if (streaksChart) streaksChart.destroy();
}

// Pie Chart - Completion Rate by Habit
function renderHabitsPieChart() {
    const ctx = document.getElementById('habitsPieChart');
    if (!ctx) return;
    
    const dates = getDatesForCurrentView();
    const data = state.habits.map(habit => getCompletionCount(habit.id, dates));
    const labels = state.habits.map(h => h.name);
    const colors = state.habits.map(h => h.color);
    
    if (habitsPieChart) habitsPieChart.destroy();
    
    habitsPieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed + ' days';
                        }
                    }
                }
            }
        }
    });
}

// Bar Chart - Weekly Progress
function renderWeeklyBarChart() {
    const ctx = document.getElementById('weeklyBarChart');
    if (!ctx) return;
    
    const labels = [];
    const data = [];
    
    // Get last 7 days
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(getDayName(date.getDay()));
        
        const completions = getTotalCompletionsForDate(date);
        const total = state.habits.length;
        const percentage = total > 0 ? Math.round((completions / total) * 100) : 0;
        data.push(percentage);
    }
    
    if (weeklyBarChart) weeklyBarChart.destroy();
    
    weeklyBarChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Completion %',
                data: data,
                backgroundColor: 'rgba(91, 155, 213, 0.7)',
                borderColor: 'rgba(91, 155, 213, 1)',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Completion: ' + context.parsed.y + '%';
                        }
                    }
                }
            }
        }
    });
}

// Line Chart - Overall Performance Trend
function renderPerformanceChart() {
    const ctx = document.getElementById('performanceChart');
    if (!ctx) return;
    
    const labels = [];
    const data = [];
    
    // Get last 14 days
    for (let i = 13; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push((date.getMonth() + 1) + '/' + date.getDate());
        
        const completions = getTotalCompletionsForDate(date);
        const total = state.habits.length;
        const percentage = total > 0 ? Math.round((completions / total) * 100) : 0;
        data.push(percentage);
    }
    
    if (performanceChart) performanceChart.destroy();
    
    performanceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Completion',
                data: data,
                backgroundColor: 'rgba(112, 173, 71, 0.2)',
                borderColor: 'rgba(112, 173, 71, 1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Completion: ' + context.parsed.y + '%';
                        }
                    }
                }
            }
        }
    });
}

// Bar Chart - Best Streaks
function renderStreaksChart() {
    const ctx = document.getElementById('streaksChart');
    if (!ctx) return;
    
    const labels = state.habits.map(h => h.name);
    const data = state.habits.map(h => calculateBestStreak(h.id));
    const colors = state.habits.map(h => h.color);
    
    if (streaksChart) streaksChart.destroy();
    
    streaksChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Best Streak',
                data: data,
                backgroundColor: colors.map(c => c + 'B3'),
                borderColor: colors,
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value + ' days';
                        }
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Best Streak: ' + context.parsed.x + ' days';
                        }
                    }
                }
            }
        }
    });
}

// Calculate best streak for a habit
function calculateBestStreak(habitId) {
    let bestStreak = 0;
    let currentStreak = 0;
    
    const allDates = Object.keys(state.completions).sort();
    let prevDate = null;
    
    for (let dateStr of allDates) {
        if (state.completions[dateStr][habitId]) {
            const currentDate = new Date(dateStr);
            
            if (prevDate) {
                const dayDiff = Math.floor((currentDate - prevDate) / (1000 * 60 * 60 * 24));
                if (dayDiff === 1) {
                    currentStreak++;
                } else {
                    currentStreak = 1;
                }
            } else {
                currentStreak = 1;
            }
            
            bestStreak = Math.max(bestStreak, currentStreak);
            prevDate = currentDate;
        } else {
            currentStreak = 0;
            prevDate = null;
        }
    }
    
    return bestStreak;
}

// ===== NOTES & TASKS FUNCTIONS =====

function saveNotes() {
    const noteText = document.getElementById('quickNotes').value.trim();
    
    if (!noteText) {
        alert('Please write something before saving!');
        return;
    }
    
    const note = {
        id: Date.now().toString(),
        text: noteText,
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    state.savedNotes.unshift(note); // Add to beginning of array
    saveToLocalStorage();
    document.getElementById('quickNotes').value = ''; // Clear input
    displaySavedNotes();
    
    // Show feedback
    const btn = document.querySelector('.btn-save-notes');
    const originalText = btn.textContent;
    btn.textContent = '✓ Saved!';
    btn.style.background = '#70AD47';
    
    setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
    }, 1500);
}

function loadNotes() {
    displaySavedNotes();
}

function displaySavedNotes() {
    const container = document.getElementById('savedNotesContent');
    
    if (state.savedNotes.length === 0) {
        container.innerHTML = '<p class="no-notes-text">No notes saved yet. Write something and click Save!</p>';
        return;
    }
    
    container.innerHTML = state.savedNotes.map(note => `
        <div class="saved-note-item">
            <div class="note-header">
                <span class="note-date">${note.date} at ${note.time}</span>
                <button class="note-delete" onclick="deleteNote('${note.id}')" title="Delete note">×</button>
            </div>
            <div class="note-content">${note.text}</div>
        </div>
    `).join('');
}

function deleteNote(noteId) {
    if (confirm('Delete this note?')) {
        state.savedNotes = state.savedNotes.filter(n => n.id !== noteId);
        saveToLocalStorage();
        displaySavedNotes();
    }
}

function addQuickTask() {
    const input = document.getElementById('newTaskInput');
    const text = input.value.trim();
    
    if (!text) return;
    
    const task = {
        id: Date.now().toString(),
        text: text,
        completed: false
    };
    
    state.tasks.push(task);
    saveToLocalStorage();
    input.value = '';
    renderTasks();
}

function toggleTask(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveToLocalStorage();
        renderTasks();
    }
}

function deleteTask(taskId) {
    state.tasks = state.tasks.filter(t => t.id !== taskId);
    saveToLocalStorage();
    renderTasks();
}

function renderTasks() {
    const container = document.getElementById('tasksList');
    
    if (state.tasks.length === 0) {
        container.innerHTML = '<li style="text-align: center; color: var(--text-secondary); padding: 20px;">No tasks yet. Add one above!</li>';
        return;
    }
    
    container.innerHTML = state.tasks.map(task => `
        <li class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTask('${task.id}')"></div>
            <span class="task-text">${task.text}</span>
            <button class="task-delete" onclick="deleteTask('${task.id}')">×</button>
        </li>
    `).join('');
}
