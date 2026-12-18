// lecturer.js - the lecturer portal (FR-07, FR-08, FR-09, FR-18)

const pageNames = ['slots', 'requests'];

// Opens a page from the left menu.
function openPage(name) {
    showPage(name, pageNames);
    if (name == 'slots') {
        loadMySlots();
    } else {
        loadRequests();
    }
}

// ---------- Page 1: my slots ----------

async function loadMySlots() {
    let slots = [];
    try {
        slots = await callApi('api/slots_mine.php', 'GET');
    } catch (error) {
        showMessage('error', error.message);
        return;
    }

    const body = document.getElementById('slots-body');
    if (slots.length == 0) {
        body.innerHTML = '<tr><td colspan="4" class="empty">You have not published any slot yet.</td></tr>';
        return;
    }

    let html = '';
    for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        html += '<tr>';
        html += '<td>' + formatDate(s.slot_date) + '</td>';
        html += '<td>' + s.start_time + ' - ' + s.end_time + '</td>';
        html += '<td>' + escapeHtml(s.location || '-') + '</td>';
        html += '<td>' + statusLabel(s.slot_status) + '</td>';
        html += '</tr>';
    }
    body.innerHTML = html;
}

// Runs when the lecturer clicks "Publish Slot".
async function createSlot(event) {
    event.preventDefault();

    try {
        await callApi('api/slots_create.php', 'POST', {
            date: document.getElementById('date').value,
            startTime: document.getElementById('start').value,
            endTime: document.getElementById('end').value,
            location: document.getElementById('location').value
        });
        document.getElementById('slot-form').reset();
        await loadMySlots();
        showMessage('ok', 'Slot published. Students can now book it.');
    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Page 2: booking requests ----------

async function loadRequests() {
    let requests = [];
    try {
        requests = await callApi('api/requests.php', 'GET');
    } catch (error) {
        showMessage('error', error.message);
        return;
    }

    const body = document.getElementById('requests-body');
    if (requests.length == 0) {
        body.innerHTML = '<tr><td colspan="6" class="empty">No booking requests yet.</td></tr>';
        return;
    }

    let html = '';
    for (let i = 0; i < requests.length; i++) {
        const r = requests[i];
        html += '<tr>';
        html += '<td>' + escapeHtml(r.student) + '<br>' + escapeHtml(r.matric_no) + '</td>';
        html += '<td>' + formatDate(r.slot_date) + '<br>' + r.start_time + ' - ' + r.end_time + '</td>';
        html += '<td>' + escapeHtml(r.location || '-') + '</td>';
        html += '<td>' + escapeHtml(r.purpose) + '</td>';
        html += '<td>' + statusLabel(r.status) + '</td>';

        // Only Pending requests can be approved or rejected
        if (r.status == 'Pending') {
            html += '<td>';
            html += '<button class="btn btn-small btn-green" onclick="answerRequest(' + r.booking_id + ', \'approve\')">Approve</button> ';
            html += '<button class="btn btn-small btn-red" onclick="answerRequest(' + r.booking_id + ', \'reject\')">Reject</button>';
            html += '</td>';
        } else {
            html += '<td>-</td>';
        }
        html += '</tr>';
    }
    body.innerHTML = html;
}

// Runs when the lecturer clicks "Approve" or "Reject". answer is 'approve' or 'reject'.
async function answerRequest(bookingId, answer) {
    let url = 'api/booking_reject.php';
    let doneText = 'Request rejected.';
    if (answer == 'approve') {
        url = 'api/booking_approve.php';
        doneText = 'Request approved.';
    }

    try {
        await callApi(url, 'POST', { id: bookingId });
        await loadRequests();
        showMessage('ok', doneText);
    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Start ----------

async function start() {
    // Do not allow choosing a date in the past
    document.getElementById('date').min = todayText();

    const user = await checkLogin('lecturer');
    if (user) {
        loadMySlots();
    }
}
start();



