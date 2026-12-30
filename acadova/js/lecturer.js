
// ---------- Lecturer Portal ----------

const lecturerPages = ['slots', 'requests', 'upcoming', 'password'];

// Switch between lecturer pages
function openPage(page) {
    showPage(page, lecturerPages);

    if (page == 'slots') {
        loadMySlots();
    } else if (page == 'requests') {
        loadRequests();
    } else if (page == 'upcoming') {
        loadUpcoming();
    }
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

        // Student's preferred date and time
        if (answer == 'approve') {
            url = 'api/slot_request_approve.php';
            doneText = 'Preferred-time request accepted.';
        } else {
            url = 'api/slot_request_reject.php';
            doneText = 'Preferred-time request rejected.';
        }

    } else {

        // Existing published-slot booking
        if (answer == 'approve') {
            url = 'api/booking_approve.php';
            doneText = 'Booking request accepted.';
        } else {
            url = 'api/booking_reject.php';
            doneText = 'Booking request rejected.';
        }
    }

    const data = { id: requestId };

    // Get meeting link for online consultation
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

        // Show actual bookings, including completed consultations.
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

            // Action button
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

    } catch (error) {
        showMessage('error', error.message);
    }
}

// ---------- Start Lecturer Portal ----------

async function start() {
    const user = await checkLogin('lecturer');

    if (user) {
        await loadMySlots();
    }
}

document.addEventListener('DOMContentLoaded', start);
