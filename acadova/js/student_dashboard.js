
// student.js - the student portal

const pageNames = ['home', 'slots', 'new', 'mine'];

let slots = [];
let selectedSlot = null;

// Opens a page from the left menu.
function openPage(name) {
    showPage(name, pageNames);

    if (name == 'home') {
        loadDashboard();
    } else if (name == 'slots') {
        loadSlots();
    } else if (name == 'new') {
        loadLecturers();
        loadRecentRequests();
    } else if (name == 'mine') {
        loadMyBookings();
    }
}

// ---------- Dashboard ----------

async function loadDashboard() {
    let bookings = [];
    let requests = [];

    try {
        bookings = await callApi('api/booking_mine.php', 'GET');
        requests = await callApi('api/slot_request_mine.php', 'GET');
    } catch (error) {
        showMessage('error', error.message);
        return;
    }

    // An approved preferred-time request already has a booking, so do not count it twice.
    const all = bookings.concat(requests.filter(function (r) {
        return r.status != 'Approved';
    }));

    const statuses = ['Pending', 'Approved', 'Completed', 'Rejected', 'Cancelled'];
    let cards = '';

    for (let i = 0; i < statuses.length; i++) {
        const total = all.filter(function (b) { return b.status == statuses[i]; }).length;
        cards += '<div class="info-card" style="flex:1; min-width:120px; text-align:center">';
        cards += '<h2>' + total + '</h2>' + statusLabel(statuses[i]) + '</div>';
    }
    document.getElementById('status-counts').innerHTML = cards;

    const today = bookings.filter(function (b) {
        return b.slot_date == todayText() && (b.status == 'Approved' || b.status == 'Pending');
    });

    let rows = '';

    for (let i = 0; i < today.length; i++) {
        const b = today[i];
        rows += '<tr><td>' + escapeHtml(b.lecturer) + '</td>';
        rows += '<td>' + escapeHtml(b.start_time) + ' - ' + escapeHtml(b.end_time) + '</td>';
        rows += '<td>' + escapeHtml(b.location || '-') + '</td>';
        rows += '<td>' + escapeHtml(b.purpose) + '</td>';
        rows += '<td>' + statusLabel(b.status) + '</td></tr>';
    }

    document.getElementById('today-body').innerHTML =
        rows || '<tr><td colspan="5" class="empty">No consultations today.</td></tr>';
}

// ---------- Page 1: Available Slots ----------

async function loadSlots() {
    const body = document.getElementById('slots-body');

    try {
        slots = await callApi('api/slotsavailable.php', 'GET');

        if (!Array.isArray(slots)) {
            throw new Error('Invalid response from available slots API.');
        }

    } catch (error) {
        showMessage('error', error.message);
        return;
    }

    if (slots.length == 0) {
        body.innerHTML =
            '<tr><td colspan="5" class="empty">No consultation slots are available right now.</td></tr>';
        return;
    }

    let html = '';

    for (let i = 0; i < slots.length; i++) {
        const s = slots[i];

        html += '<tr>';
        html += '<td>' + escapeHtml(s.lecturer) + '</td>';
        html += '<td>' + formatDate(s.slot_date) + '</td>';
        html += '<td>' + escapeHtml(s.start_time) + ' - ' + escapeHtml(s.end_time) + '</td>';
        html += '<td>' + escapeHtml(s.location || '-') + '</td>';
        html += '<td><button class="btn btn-small" onclick="selectSlot(' + i + ')">Select</button></td>';
        html += '</tr>';
    }

    body.innerHTML = html;
}

// Select a consultation slot.
function selectSlot(index) {
    selectedSlot = slots[index];

    document.getElementById('selected-slot').value =
        selectedSlot.lecturer + ', ' +
        formatDate(selectedSlot.slot_date) + ', ' +
        selectedSlot.start_time + ' - ' +
        selectedSlot.end_time;

    hideMessage();
}

// Submit a consultation booking.
async function submitBooking(event) {
    event.preventDefault();

    const purpose = document.getElementById('purpose').value.trim();
    const consultationType = document.getElementById('consultation-type').value;

    if (selectedSlot == null) {
        showMessage('error', 'Please select a consultation slot first.');
        return;
    }

    if (purpose == '') {
        showMessage('error', 'Please state the purpose of the consultation.');
        return;
    }

    try {
        await callApi('api/booking_create.php', 'POST', {
            slotId: selectedSlot.slot_id,
            purpose: purpose,
            consultationType: consultationType
        });

        selectedSlot = null;

        document.getElementById('selected-slot').value = '';
        document.getElementById('purpose').value = '';
        document.getElementById('consultation-type').value = 'Face-to-Face';

        await loadSlots();

        showMessage('ok',
            'Request submitted. The lecturer will approve or reject it.');

    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Page 2: Request New Slot ----------

// Load lecturer names into the dropdown.
async function loadLecturers() {
    const dropdown = document.getElementById('request-lecturer');

    try {
        const lecturers = await callApi('api/lecturers_list.php', 'GET');

        let html = '<option value="">Select Lecturer</option>';

        for (let i = 0; i < lecturers.length; i++) {
            const lecturer = lecturers[i];

            html += '<option value="' + lecturer.user_id + '">';
            html += escapeHtml(lecturer.full_name);
            html += ' (' + escapeHtml(lecturer.staff_id) + ')';
            html += '</option>';
        }

        dropdown.innerHTML = html;

    } catch (error) {
        showMessage('error', error.message);
    }
}

// Submit a new preferred slot request.
async function submitNewSlotRequest(event) {
    event.preventDefault();

    const lecturerId =
        document.getElementById('request-lecturer').value;

    const date =
        document.getElementById('request-date').value;

    const startTime =
        document.getElementById('request-start').value;

    const endTime =
        document.getElementById('request-end').value;

    const consultationType =
        document.getElementById('request-type').value;

    const purpose =
        document.getElementById('request-purpose').value.trim();

    if (lecturerId == '' || date == '' || startTime == '' ||
        endTime == '' || purpose == '') {

        showMessage('error', 'Please complete all required fields.');
        return;
    }

    if (endTime <= startTime) {
        showMessage('error', 'End time must be later than start time.');
        return;
    }

    if (date < todayText()) {
        showMessage('error', 'Preferred date cannot be in the past.');
        return;
    }

    try {
        await callApi('api/slot_request_create.php', 'POST', {
            lecturerId: lecturerId,
            date: date,
            startTime: startTime,
            endTime: endTime,
            consultationType: consultationType,
            purpose: purpose
        });

        document.getElementById('new-request-form').reset();

        await loadRecentRequests();

        showMessage('ok',
            'Your new slot request has been submitted successfully.');

    } catch (error) {
        showMessage('error', error.message);
    }
}

// Load the student's recent slot requests.
async function loadRecentRequests() {
    const container = document.getElementById('recent-requests');

    try {
        const requests =
            await callApi('api/slot_request_mine.php', 'GET');

        if (requests.length == 0) {
            container.innerHTML =
                '<p class="empty">No slot requests yet.</p>';
            return;
        }

        let html = '';

        for (let i = 0; i < requests.length; i++) {
            const r = requests[i];

            html += '<div class="recent-request">';

            html += '<div class="recent-request-top">';
            html += '<strong>' + escapeHtml(r.lecturer) + '</strong>';
            html += statusLabel(r.status);
            html += '</div>';

            html += '<p>' + formatDate(r.preferred_date) + '</p>';
            html += '<p>' + escapeHtml(r.start_time) +
                    ' - ' + escapeHtml(r.end_time) + '</p>';

            html += '<p>' + escapeHtml(r.consultation_type) + '</p>';
            html += '<p>' + escapeHtml(r.purpose) + '</p>';

            html += '</div>';
        }

        container.innerHTML = html;

    } catch (error) {
        container.innerHTML =
            '<p class="empty">Unable to load recent requests.</p>';

        showMessage('error', error.message);
    }
}

// ---------- Page 3: My Consultations ----------

async function loadMyBookings() {
    let bookings = [];

    try {
        bookings = await callApi('api/booking_mine.php', 'GET');

    } catch (error) {
        showMessage('error', error.message);
        return;
    }

    const body = document.getElementById('mine-body');

    if (bookings.length == 0) {
        body.innerHTML =
            '<tr><td colspan="6" class="empty">You have not requested any consultation yet.</td></tr>';
        return;
    }

    let html = '';

    for (let i = 0; i < bookings.length; i++) {
        const b = bookings[i];

        html += '<tr>';

        html += '<td>' + escapeHtml(b.lecturer) + '</td>';

        html += '<td>' + formatDate(b.slot_date) +
                '<br>' + escapeHtml(b.start_time) +
                ' - ' + escapeHtml(b.end_time) + '</td>';

        html += '<td>' + escapeHtml(b.location || '-') + '</td>';
        html += '<td>' + escapeHtml(b.purpose) + '</td>';
        html += '<td>' + statusLabel(b.status) + '</td>';

        if (b.status == 'Pending' || b.status == 'Approved') {
            html += '<td><button class="btn btn-small btn-red" onclick="cancelBooking(' +
                    b.booking_id + ')">Cancel</button></td>';
        } else {
            html += '<td>-</td>';
        }

        html += '</tr>';
    }

    body.innerHTML = html;
}

// Cancel an existing consultation.
async function cancelBooking(bookingId) {
    if (!confirm('Cancel this consultation request?')) {
        return;
    }

    try {
        await callApi('api/booking_cancel.php', 'POST', {
            id: bookingId
        });

        await loadMyBookings();

        showMessage('ok', 'Consultation cancelled.');

    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Start ----------

async function start() {
    const user = await checkLogin('student');

    if (user) {
        document.getElementById('request-date').min = todayText();

        await loadDashboard();
    }
}

start();
