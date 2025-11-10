/* ---------------------------------------------
   GLOBAL MENU
--------------------------------------------- */
function openMenu() {
    document.getElementById("sideMenu").classList.add("open");
}
function closeMenu() {
    document.getElementById("sideMenu").classList.remove("open");
}

/* ---------------------------------------------
   GLOBAL THEME TOGGLE (works on ALL pages)
--------------------------------------------- */
function toggleTheme() {
    const body = document.body;
    const isLight = body.classList.toggle("light-theme");

    // ✅ Save preference
    localStorage.setItem("secOddsTheme", isLight ? "light" : "dark");
}

/* ---------------------------------------------
   APPLY THEME ON PAGE LOAD
--------------------------------------------- */
window.addEventListener("DOMContentLoaded", () => {
    const saved = localStorage.getItem("secOddsTheme");
    if (saved === "light") {
        document.body.classList.add("light-theme");
    }
});
