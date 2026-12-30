// common.js - small functions used by all pages.

// Sends a request to a PHP file and returns the answer.
// method is 'GET' or 'POST'. data is optional (the information to send).
async function callApi(url, method, data) {
    const options = {
        method: method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (data) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    let result = {};
    try {
        result = await response.json();
    } catch (error) {
        // the answer was not JSON, so we keep the empty result
    }

    // Not logged in (for example the session ended): go back to the login page
    if (response.status == 401 && !url.includes('login.php')) {
        window.location.href = 'index.html';
    }

    if (!response.ok) {
        throw new Error(result.error || 'Something went wrong. Please try again.');
    }
    return result;
}

// Makes text safe before putting it inside HTML (stops someone typing <script>).
function escapeHtml(text) {
    if (text === null || text === undefined) {
        return '';
    }
    text = String(text);
    text = text.replace(/&/g, '&amp;');
    text = text.replace(/</g, '&lt;');
    text = text.replace(/>/g, '&gt;');
    text = text.replace(/"/g, '&quot;');
    return text;
}

// Changes 2026-12-17 into 17 Dec 2026
function formatDate(dateText) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const parts = dateText.split('-');
    const year = parts[0];
    const month = parseInt(parts[1]) - 1;
    const day = parseInt(parts[2]);
    return day + ' ' + months[month] + ' ' + year;
}

// Returns today's date as YYYY-MM-DD
function todayText() {
    const now = new Date();
    let month = now.getMonth() + 1;
    let day = now.getDate();
    if (month < 10) { month = '0' + month; }
    if (day < 10) { day = '0' + day; }
    return now.getFullYear() + '-' + month + '-' + day;
}

// Returns the coloured status label, for example Pending or Approved
function statusLabel(status) {
    return '<span class="badge ' + escapeHtml(status) + '">' + escapeHtml(status) + '</span>';
}

// Shows a message at the top of the page. type is 'ok' or 'error'.
function showMessage(type, text) {
    const box = document.getElementById('message');
    box.className = 'message message-' + type;
    box.textContent = text;
    box.style.display = 'block';
}

function hideMessage() {
    document.getElementById('message').style.display = 'none';
}

// Shows one page (section) and hides the others.
// The section id must be 'page-' + name, and the menu button id must be 'menu-' + name.
function showPage(name, allNames) {
    for (let i = 0; i < allNames.length; i++) {
        document.getElementById('page-' + allNames[i]).style.display = 'none';
        document.getElementById('menu-' + allNames[i]).className = '';
    }
    document.getElementById('page-' + name).style.display = 'block';
    document.getElementById('menu-' + name).className = 'active';
    hideMessage();
}

// Checks who is logged in. Sends the visitor back to the login page if the role is wrong.
async function checkLogin(role) {
    try {
        const user = await callApi('api/me.php', 'GET');
        if (user.role != role) {
            window.location.href = 'index.html';
            return null;
        }
        document.getElementById('user-name').textContent = user.fullName;
        if (role == 'student') {
            document.getElementById('user-id').textContent = 'Matric No: ' + user.loginId;
        } else {
            document.getElementById('user-id').textContent = 'Staff ID: ' + user.loginId;
        }
        return user;
    } catch (error) {
        return null;
    }
}

async function logout() {
    await callApi('api/logout.php', 'POST');
    window.location.href = 'index.html';
}

async function changePassword(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword.length < 8) {
        showMessage('error', 'New password must be at least 8 characters long.');
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage('error', 'New password and confirmation do not match.');
        return;
    }

    try {
        await callApi('api/change_password.php', 'POST', {
            currentPassword: currentPassword,
            newPassword: newPassword
        });

        document.querySelector('#page-password form').reset();
        showMessage('ok', 'Password updated successfully.');
    } catch (error) {
        showMessage('error', error.message);
    }
}

