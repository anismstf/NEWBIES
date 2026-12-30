// ---------- Lecturer Portal ----------

const lecturerPages = ['dashboard', 'slots', 'requests', 'upcoming'];

let dashboardSlots = [];
let dashboardRequests = [];
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth(); // 0-indexed
let selectedDateKey = toDateKey(new Date());

function toDateKey(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function normalizeDateKey(raw) {
    if (!raw) return '';
    return String(raw).slice(0, 10);
}

// Switch between lecturer pages
function openPage(page) {
    showPage(page, lecturerPages);

    if (page == 'dashboard') {
        loadDashboard();
    } else if (page == 'slots') {
        loadMySlots();
    } else if (page == 'requests') {
        loadRequests();
    } else if (page == 'upcoming') {
        loadUpcoming();
    }
}

// ---------- Page 0: Dashboard ----------

async function loadDashboard() {
    const todayEl = document.getElementById('today-pill');
    if (todayEl) {
        todayEl.textContent = new Date().toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    try {
        const [slotsRes, requestsRes] = await Promise.all([
            callApi('api/slots_mine.php', 'GET'),
            callApi('api/request.php', 'GET')
        ]);

        dashboardSlots = Array.isArray(slotsRes) ? slotsRes : [];
        dashboardRequests = Array.isArray(requestsRes) ? requestsRes : [];

        const availableCount = dashboardSlots.filter(s => s.slot_status == 'Available').length;
        const bookedCount = dashboardSlots.filter(s => s.slot_status == 'Booked').length;
        const pendingCount = dashboardRequests.filter(r => r.status == 'Pending').length;
        const upcomingCount = dashboardRequests.filter(
            r => r.request_type == 'booking' && (r.status == 'Approved' || r.status == 'Completed')
        ).length;

        document.getElementById('kpi-available').textContent = availableCount;
        document.getElementById('kpi-booked').textContent = bookedCount;
        document.getElementById('kpi-pending').textContent = pendingCount;
        document.getElementById('kpi-upcoming').textContent = upcomingCount;

        renderCalendar();
        renderSelectedDaySchedule();
    } catch (error) {
        showMessage('error', error.message);
    }
}

function changeMonth(delta) {
    calMonth += delta;
    if (calMonth < 0) {
        calMonth = 11;
        calYear -= 1;
    } else if (calMonth > 11) {
        calMonth = 0;
        calYear += 1;
    }
    renderCalendar();
}

function selectDateKey(key) {
    selectedDateKey = key;
    renderCalendar();
    renderSelectedDaySchedule();
}

function renderCalendar() {
    const label = document.getElementById('cal-month-label');
    const grid = document.getElementById('cal-grid');
    if (!label || !grid) return;

    const firstDay = new Date(calYear, calMonth, 1);
    const lastDay = new Date(calYear, calMonth + 1, 0);
    const startWeekday = firstDay.getDay(); // 0=Sun
    const totalDays = lastDay.getDate();

    label.textContent = firstDay.toLocaleDateString('en-GB', {
        month: 'long',
        year: 'numeric'
    });

    const eventDates = new Set();
    dashboardSlots.forEach(s => {
        const k = normalizeDateKey(s.slot_date);
        if (k) eventDates.add(k);
    });
    dashboardRequests.forEach(r => {
        const k = normalizeDateKey(r.slot_date);
        if (k) eventDates.add(k);
    });

    const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let html = dows.map(d => `<div class="cal-dow">${d}</div>`).join('');

    for (let i = 0; i < startWeekday; i++) {
        html += '<div class="cal-day empty"></div>';
    }

    for (let day = 1; day <= totalDays; day++) {
        const key = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const classes = ['cal-day'];
        if (eventDates.has(key)) classes.push('has-event');
        if (key === selectedDateKey) classes.push('selected');

        html += `<button type="button" class="${classes.join(' ')}" onclick="selectDateKey('${key}')">${day}</button>`;
    }

    grid.innerHTML = html;
}

function renderSelectedDaySchedule() {
    const heading = document.getElementById('selected-date-label');
    const container = document.getElementById('selected-day-items');
    if (!heading || !container) return;

    heading.textContent = 'Schedule — ' + formatDate(selectedDateKey);

    const daySlots = dashboardSlots.filter(s => normalizeDateKey(s.slot_date) === selectedDateKey);
    const dayReqs = dashboardRequests.filter(r => normalizeDateKey(r.slot_date) === selectedDateKey);

    if (daySlots.length === 0 && dayReqs.length === 0) {
        container.innerHTML = '<p class="empty">No slots or consultations on this date.</p>';
        return;
    }

    let html = '';

    dayReqs.forEach(r => {
        html += '<div class="schedule-item">';
        html += `<strong>${escapeHtml(r.student || 'Student')}</strong> (${escapeHtml(r.matric_no || '-')})<br>`;
        html += `${escapeHtml(r.start_time)} - ${escapeHtml(r.end_time)} · ${escapeHtml(r.consultation_type || '')}<br>`;
        html += `Status: ${statusLabel(r.status)}`;
        html += '</div>';
    });

    daySlots.forEach(s => {
        html += '<div class="schedule-item">';
        html += `<strong>Slot</strong> · ${escapeHtml(s.start_time)} - ${escapeHtml(s.end_time)}<br>`;
        html += `Location: ${escapeHtml(s.location || '-')} · ${statusLabel(s.slot_status)}`;
        html += '</div>';
    });

    container.innerHTML = html;
}

// ---------- Page 1: Manage Consultation Slots ----------

async function loadMySlots() {
    const body = document.getElementById('slots-body');

    try {
        const slots = await callApi('api/slots_mine.php', 'GET');

        if (!Array.isArray(slots) || slots.length == 0) {
            body.innerHTML = '<tr><td colspan="4" class="empty">No consultation slots yet.</td></tr>';
            return;
        }

        let html = '';

        for (let i = 0; i < slots.length; i++) {
            const s = slots[i];

            html += '<tr>';
            html += '<td>' + formatDate(s.slot_date) + '</td>';
            html += '<td>' + escapeHtml(s.start_time) + ' - ' + escapeHtml(s.end_time) + '</td>';
            html += '<td>' + escapeHtml(s.location || '-') + '</td>';
            html += '<td>' + statusLabel(s.slot_status) + '</td>';
            html += '</tr>';
        }

        body.innerHTML = html;

    } catch (error) {
        showMessage('error', error.message);
    }
}

// Create consultation slot
async function createSlot(event) {
    event.preventDefault();

    const date = document.getElementById('date').value;
    const start = document.getElementById('start').value;
    const end = document.getElementById('end').value;
    const location = document.getElementById('location').value.trim();

    if (date == '' || start == '' || end == '') {
        showMessage('error', 'Please complete the date and time fields.');
        return;
    }

    if (end <= start) {
        showMessage('error', 'End time must be later than start time.');
        return;
    }

    try {
        await callApi('api/create_slots.php', 'POST', {
            date: date,
            startTime: start,
            endTime: end,
            location: location
        });

        document.getElementById('slot-form').reset();

        await loadMySlots();
        await loadDashboard();

        showMessage('ok', 'Consultation slot published successfully.');

    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Page 2: Booking Requests ----------

async function loadRequests() {
    const body = document.getElementById('requests-body');

    try {
        const requests = await callApi('api/request.php', 'GET');

        if (!Array.isArray(requests) || requests.length == 0) {
            body.innerHTML = '<tr><td colspan="7" class="empty">No booking requests yet.</td></tr>';
            return;
        }

        let html = '';

        for (let i = 0; i < requests.length; i++) {
            const r = requests[i];
            const requestId = Number(r.booking_id);
            const requestType = r.request_type;

            html += '<tr>';

            html += '<td>';
            html += escapeHtml(r.student) + '<br>';
            html += escapeHtml(r.matric_no);
            html += '</td>';

            html += '<td>';
            html += formatDate(r.slot_date) + '<br>';
            html += escapeHtml(r.start_time) + ' - ' + escapeHtml(r.end_time);
            html += '</td>';

            html += '<td>' + escapeHtml(r.consultation_type) + '</td>';
            html += '<td>' + escapeHtml(r.purpose) + '</td>';
            html += '<td>' + statusLabel(r.status) + '</td>';

            // Meeting link
            html += '<td>';

            if (r.status == 'Pending' && r.consultation_type == 'Online') {
                html += '<input type="url" id="meeting-link-' + requestType + '-' + requestId + '" placeholder="Enter meeting link">';
            } else if (r.meeting_link) {
                html += '<a href="' + escapeHtml(r.meeting_link) + '" target="_blank" rel="noopener noreferrer">Open Link</a>';
            } else {
                html += '-';
            }

            html += '</td>';

            // Accept or reject
            if (r.status == 'Pending') {
                html += '<td>';

                html += '<button class="btn btn-small btn-green" ';
                html += 'onclick="answerRequest(' + requestId + ', \'' + requestType + '\', \'approve\')">';
                html += 'Accept</button> ';

                html += '<button class="btn btn-small btn-red" ';
                html += 'onclick="answerRequest(' + requestId + ', \'' + requestType + '\', \'reject\')">';
                html += 'Reject</button>';

                html += '</td>';
            } else {
                html += '<td>-</td>';
            }

            html += '</tr>';
        }

        body.innerHTML = html;

    } catch (error) {
        showMessage('error', error.message);
    }
}

// Accept or reject a request
async function answerRequest(requestId, requestType, answer) {
    let url = '';
    let doneText = '';

    if (requestType == 'slot_request') {
        if (answer == 'approve') {
            url = 'api/slot_request_approve.php';
            doneText = 'Preferred-time request accepted.';
        } else {
            url = 'api/slot_request_reject.php';
            doneText = 'Preferred-time request rejected.';
        }
    } else {
        if (answer == 'approve') {
            url = 'api/booking_approve.php';
            doneText = 'Booking request accepted.';
        } else {
            url = 'api/booking_reject.php';
            doneText = 'Booking request rejected.';
        }
    }

    const data = { id: requestId };

    if (answer == 'approve') {
        const linkInput = document.getElementById(
            'meeting-link-' + requestType + '-' + requestId
        );

        if (linkInput) {
            data.meetingLink = linkInput.value.trim();
        }
    }

    try {
        await callApi(url, 'POST', data);

        await loadRequests();

        if (answer == 'approve') {
            await loadMySlots();
        }

        await loadDashboard();

        showMessage('ok', doneText);

    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Page 3: Upcoming Consultations ----------

async function loadUpcoming() {
    const body = document.getElementById('upcoming-body');

    try {
        const requests = await callApi('api/request.php', 'GET');

        const upcoming = requests.filter(function(r) {
            return r.request_type == 'booking' &&
                   (r.status == 'Approved' || r.status == 'Completed');
        });

        if (upcoming.length == 0) {
            body.innerHTML = '<tr><td colspan="7" class="empty">No upcoming consultations.</td></tr>';
            return;
        }

        let html = '';

        for (let i = 0; i < upcoming.length; i++) {
            const r = upcoming[i];

            html += '<tr>';

            html += '<td>';
            html += escapeHtml(r.student) + '<br>';
            html += escapeHtml(r.matric_no);
            html += '</td>';

            html += '<td>';
            html += formatDate(r.slot_date) + '<br>';
            html += escapeHtml(r.start_time) + ' - ' + escapeHtml(r.end_time);
            html += '</td>';

            html += '<td>' + escapeHtml(r.consultation_type) + '</td>';
            html += '<td>' + escapeHtml(r.purpose) + '</td>';

            html += '<td>';

            if (r.consultation_type == 'Online' && r.meeting_link) {
                html += '<a href="' + escapeHtml(r.meeting_link) + '" target="_blank" rel="noopener noreferrer">Open Meeting Link</a>';
            } else {
                html += escapeHtml(r.location || '-');
            }

            html += '</td>';

            html += '<td>' + statusLabel(r.status) + '</td>';

            html += '<td>';

            if (r.status == 'Approved') {
                html += '<button class="btn btn-small btn-green" ';
                html += 'onclick="completeBooking(' + Number(r.booking_id) + ')">';
                html += 'Mark as Completed</button>';
            } else {
                html += 'Completed';
            }

            html += '</td>';

            html += '</tr>';
        }

        body.innerHTML = html;

    } catch (error) {
        showMessage('error', error.message);
    }
}

// Mark consultation as completed
async function completeBooking(bookingId) {
    if (!confirm('Mark this consultation as completed?')) {
        return;
    }

    try {
        await callApi('api/booking_complete.php', 'POST', {
            id: bookingId
        });

        showMessage('ok', 'Consultation marked as completed.');

        await loadUpcoming();
        await loadDashboard();

    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Start Lecturer Portal ----------

async function start() {
    const user = await checkLogin('lecturer');

    if (user) {
        await loadDashboard();
    }
}

document.addEventListener('DOMContentLoaded', start);
    }
}

document.addEventListener('DOMContentLoaded', start);
