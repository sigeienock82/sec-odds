/* =========================================================
   MENU.JS — Toggle Menu + Theme Switcher
========================================================= */

const sideMenu = document.querySelector(".side-menu");
const toggleBtn = document.querySelector(".menu-toggle");
const closeBtn = document.querySelector(".close-menu");

// -------------------------------
// Open side menu
// -------------------------------
if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
        sideMenu.classList.add("open");
    });
}

// -------------------------------
// Close side menu
// -------------------------------
if (closeBtn) {
    closeBtn.addEventListener("click", () => {
        sideMenu.classList.remove("open");
    });
}

// -------------------------------
// Close menu when clicking outside
// -------------------------------
document.addEventListener("click", (e) => {
    if (!sideMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
        sideMenu.classList.remove("open");
    }
});


// ========================================================
// THEME SWITCHING
// ========================================================

const themeBtn = document.getElementById("themeToggle");

if (themeBtn) {
    themeBtn.addEventListener("click", () => {
        let current = localStorage.getItem("theme") || "light";

        if (current === "light") {
            document.body.classList.add("dark-mode");
            localStorage.setItem("theme", "dark");
            themeBtn.textContent = "Light Mode";
        } else {
            document.body.classList.remove("dark-mode");
            localStorage.setItem("theme", "light");
            themeBtn.textContent = "Dark Mode";
        }
    });
}


// ========================================================
// APPLY SAVED THEME ON EVERY PAGE
// ========================================================
function applySavedTheme() {
    const saved = localStorage.getItem("theme") || "light";

    if (saved === "dark") {
        document.body.classList.add("dark-mode");

        if (themeBtn) themeBtn.textContent = "Light Mode";
    } else {
        document.body.classList.remove("dark-mode");

        if (themeBtn) themeBtn.textContent = "Dark Mode";
    }
}

applySavedTheme();
