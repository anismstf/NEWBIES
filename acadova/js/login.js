// login.js - the login page (FR-01, FR-02)

// Changes the label when the user picks Student or Lecturer.
function changeRole() {
    const role = document.getElementById('role').value;
    if (role == 'student') {
        document.getElementById('id-label').textContent = 'Matric No';
        document.getElementById('loginId').placeholder = 'e.g. 312754';
    } else {
        document.getElementById('id-label').textContent = 'Staff ID';
        document.getElementById('loginId').placeholder = 'e.g. 20458';
    }
}

// Runs when the user clicks "Log In".
async function login(event) {
    event.preventDefault();   // stop the page from reloading
    document.getElementById('error').textContent = '';

    const role = document.getElementById('role').value;
    const loginId = document.getElementById('loginId').value.trim();
    const password = document.getElementById('password').value;

    try {
        // Send the details to api/login.php
        const user = await callApi('api/login.php', 'POST', {
            role: role,
            loginId: loginId,
            password: password
        });

        // Login worked: open the correct portal
        if (user.role == 'student') {
            window.location.href = 'student_dashboard.html';
        } else {
            window.location.href = 'lecturer.html';
        }
    } catch (error) {
        document.getElementById('error').textContent = error.message;
    }
}