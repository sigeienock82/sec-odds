/* ======================================================
   AUTH.JS — Registration, Login, Forgot Password
   LocalStorage version (Frontend Only)
====================================================== */

// -------- Helper: Load Users --------
function loadUsers() {
    return JSON.parse(localStorage.getItem("users") || "[]");
}

// -------- Helper: Save Users --------
function saveUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
}

// -------- Helper: Save Login Session --------
function saveSession(user) {
    localStorage.setItem("loggedUser", JSON.stringify(user));
}

// -------- Helper: Logout --------
function logout() {
    localStorage.removeItem("loggedUser");
    window.location.href = "index.html";
}



// =====================================================
// ✅ REGISTRATION
// =====================================================
if (document.getElementById("registerForm")) {

    document.getElementById("registerForm").addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("regName").value.trim();
        const phone = document.getElementById("regPhone").value.trim();
        const pass = document.getElementById("regPass").value.trim();

        let users = loadUsers();

        // ---- phone format validation ----
        const allowedPrefixes = ["+254", "+255", "+267"];
        const validPrefix = allowedPrefixes.some(prefix => phone.startsWith(prefix));

        if (!validPrefix) {
            alert("❌ Phone must start with +254, +255, or +267");
            return;
        }

        if (users.some(u => u.phone === phone)) {
            alert("❌ This phone number is already registered!");
            return;
        }

        // Save new user
        users.push({
            name,
            phone,
            pass,
            premium: false,
            premiumExpiry: null
        });

        saveUsers(users);

        alert("✅ Registration successful! Please login now.");

        window.location.href = "login.html";
    });
}



// =====================================================
// ✅ LOGIN
// =====================================================
if (document.getElementById("loginForm")) {

    document.getElementById("loginForm").addEventListener("submit", (e) => {
        e.preventDefault();

        const phone = document.getElementById("loginPhone").value.trim();
        const pass = document.getElementById("loginPass").value.trim();

        let users = loadUsers();

        const found = users.find(u => u.phone === phone && u.pass === pass);

        if (!found) {
            alert("❌ Incorrect phone or password");
            return;
        }

        saveSession(found);

        alert("✅ Login successful!");

        window.location.href = "dashboard.html";
    });
}



// =====================================================
// ✅ FORGOT PASSWORD (send fake reset)
// =====================================================
if (document.getElementById("forgotForm")) {

    document.getElementById("forgotForm").addEventListener("submit", (e) => {
        e.preventDefault();

        const phone = document.getElementById("forgotPhone").value.trim();

        let users = loadUsers();

        const found = users.find(u => u.phone === phone);

        if (!found) {
            alert("❌ No account found with this phone.");
            return;
        }

        alert("✅ A reset link has been generated. Enter new password on next screen.");

        // Store temporary session for password reset
        localStorage.setItem("resetPhone", phone);

        window.location.href = "reset.html";
    });
}



// =====================================================
// ✅ RESET PASSWORD (after forgot)
// =====================================================
if (document.getElementById("resetForm")) {

    document.getElementById("resetForm").addEventListener("submit", (e) => {
        e.preventDefault();

        const newPass = document.getElementById("newPass").value.trim();

        const phone = localStorage.getItem("resetPhone");

        let users = loadUsers();

        const index = users.findIndex(u => u.phone === phone);

        if (index === -1) {
            alert("❌ Error — user not found.");
            return;
        }

        users[index].pass = newPass;

        saveUsers(users);

        localStorage.removeItem("resetPhone");

        alert("✅ Password reset successful. Please login.");

        window.location.href = "login.html";
    });
}

