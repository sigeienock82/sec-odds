/* =========================================================
   SEE-PHOTO.JS
   - Opens admin-posted photos in fullscreen modal
   - Supports zoom (phone & PC)
   - Works on all pages: dashboard & admin
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    const storedPhoto = localStorage.getItem("postedPhoto");
    const seeBtn = document.getElementById("seePhotoBtn");
    const container = document.getElementById("photoModalContainer");

    if (!seeBtn || !container) return;

    seeBtn.addEventListener("click", () => {
        if (!storedPhoto) {
            alert("No photo has been posted yet.");
            return;
        }
        openPhotoModal(storedPhoto);
    });
});

/* =========================================================
   OPEN FULLSCREEN PHOTO
========================================================= */
function openPhotoModal(photoURL) {

    // Create modal
    const modal = document.createElement("div");
    modal.className = "photo-modal-overlay";
    modal.innerHTML = `
        <div class="photo-modal-content">
            <span class="close-photo">&times;</span>
            <img src="${photoURL}" id="zoomImg" />
        </div>
    `;

    document.body.appendChild(modal);

    // Close modal
    modal.querySelector(".close-photo").onclick = () => modal.remove();
    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };

    enableZoom(document.getElementById("zoomImg"));
}

/* =========================================================
   ZOOM SUPPORT
========================================================= */
function enableZoom(img) {
    let scale = 1;
    let startDistance = 0;

    /* PC scroll zoom */
    img.addEventListener("wheel", (e) => {
        e.preventDefault();
        scale += e.deltaY * -0.0015;
        scale = Math.min(Math.max(1, scale), 5);
        img.style.transform = `scale(${scale})`;
    });

    /* Phone pinch zoom */
    img.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) {
            startDistance = getDistance(e.touches[0], e.touches[1]);
        }
    });

    img.addEventListener("touchmove", (e) => {
        if (e.touches.length === 2) {
            let newDistance = getDistance(e.touches[0], e.touches[1]);
            scale += (newDistance - startDistance) * 0.003;
            scale = Math.min(Math.max(1, scale), 5);
            img.style.transform = `scale(${scale})`;
            startDistance = newDistance;
        }
    });
}

function getDistance(t1, t2) {
    return Math.sqrt(
        (t1.pageX - t2.pageX) ** 2 +
        (t1.pageY - t2.pageY) ** 2
    );
}
