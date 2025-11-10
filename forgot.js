let resetCode = null;
let resetPhone = null;

document.getElementById("forgotForm").addEventListener("submit", function (e){
    e.preventDefault();

    const phone = document.getElementById("forgotPhone").value.trim();
    const users = JSON.parse(localStorage.getItem("users") || "[]");

    const found = users.find(u => u.phone === phone);

    if (!found) return alert("No user found with this phone.");

    resetCode = Math.floor(100000 + Math.random() * 900000);
    resetPhone = phone;

    alert("Your reset code is: " + resetCode);

    document.getElementById("forgotSection").style.display = "none";
    document.getElementById("codeSection").style.display = "block";
});

document.getElementById("verifyCodeBtn").addEventListener("click", function (){
    const entered = document.getElementById("resetCode").value.trim();

    if (entered !== resetCode.toString()) {
        return alert("Incorrect code.");
    }

    document.getElementById("codeSection").style.display = "none";
    document.getElementById("resetSection").style.display = "block";
});

document.getElementById("resetForm").addEventListener("submit", function (e){
    e.preventDefault();

    const pass = document.getElementById("newPass").value.trim();
    const pass2 = document.getElementById("newPass2").value.trim();

    if (pass !== pass2) return alert("Passwords do not match.");
    if (pass.length < 5) return alert("Password too short.");

    let users = JSON.parse(localStorage.getItem("users") || "[]");

    users = users.map(u =>
        u.phone === resetPhone ? { ...u, pass: pass } : u
    );

    localStorage.setItem("users", JSON.stringify(users));

    alert("Password reset successful!");
    location.href = "login.html";
});
