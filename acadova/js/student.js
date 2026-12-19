// student.js - the student portal (FR-03, FR-04, FR-05, FR-06, FR-18)

const pageNames = ['slots', 'mine'];
let slots = [];            // the available slots shown in the table
let selectedSlot = null;   // the slot the student clicked "Select" on

// Opens a page from the left menu.
function openPage(name) {
    showPage(name, pageNames);
    if (name == 'slots') {
        loadSlots();
    } else {
        loadMyBookings();
    }
}

// ---------- Page 1: available slots ----------

async function loadSlots() {
    try {
        slots = await callApi('api/slotsavailable.php', 'GET');
    } catch (error) {
        showMessage('error', error.message);
        return;
    }

    const body = document.getElementById('slots-body');
    if (slots.length == 0) {
        body.innerHTML = '<tr><td colspan="5" class="empty">No consultation slots are available right now.</td></tr>';
        return;
    }

    // Build one table row for each slot
    let html = '';
    for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        html += '<tr>';
        html += '<td>' + escapeHtml(s.lecturer) + '</td>';
        html += '<td>' + formatDate(s.slot_date) + '</td>';
        html += '<td>' + s.start_time + ' - ' + s.end_time + '</td>';
        html += '<td>' + escapeHtml(s.location || '-') + '</td>';
        html += '<td><button class="btn btn-small" onclick="selectSlot(' + i + ')">Select</button></td>';
        html += '</tr>';
    }
    body.innerHTML = html;
}

// Runs when the student clicks "Select". index is the position in the slots list.
function selectSlot(index) {
    selectedSlot = slots[index];
    document.getElementById('selected-slot').value =
        selectedSlot.lecturer + ', ' + formatDate(selectedSlot.slot_date) + ', ' +
        selectedSlot.start_time + ' - ' + selectedSlot.end_time;
    hideMessage();
}

// Runs when the student clicks "Submit Request".
async function submitBooking(event) {
    event.preventDefault();

    const purpose = document.getElementById('purpose').value.trim();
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
            purpose: purpose
        });
        // Clear the form and reload the list
        selectedSlot = null;
        document.getElementById('selected-slot').value = '';
        document.getElementById('purpose').value = '';
        await loadSlots();
        showMessage('ok', 'Request submitted. The lecturer will approve or reject it.');
    } catch (error) {
        showMessage('error', error.message);
        loadSlots();
    }
}

// ---------- Page 2: my consultations ----------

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
        body.innerHTML = '<tr><td colspan="6" class="empty">You have not requested any consultation yet.</td></tr>';
        return;
    }

    let html = '';
    for (let i = 0; i < bookings.length; i++) {
        const b = bookings[i];
        html += '<tr>';
        html += '<td>' + escapeHtml(b.lecturer) + '</td>';
        html += '<td>' + formatDate(b.slot_date) + '<br>' + b.start_time + ' - ' + b.end_time + '</td>';
        html += '<td>' + escapeHtml(b.location || '-') + '</td>';
        html += '<td>' + escapeHtml(b.purpose) + '</td>';
        html += '<td>' + statusLabel(b.status) + '</td>';

        // Only Pending and Approved bookings can be cancelled
        if (b.status == 'Pending' || b.status == 'Approved') {
            html += '<td><button class="btn btn-small btn-red" onclick="cancelBooking(' + b.booking_id + ')">Cancel</button></td>';
        } else {
            html += '<td>-</td>';
        }
        html += '</tr>';
    }
    body.innerHTML = html;
}

// Runs when the student clicks "Cancel".
async function cancelBooking(bookingId) {
    if (!confirm('Cancel this consultation request?')) {
        return;
    }
    try {
        await callApi('api/booking_cancel.php', 'POST', { id: bookingId });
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
        loadSlots();
    }
}
start(); 