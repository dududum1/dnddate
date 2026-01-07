/**
 * Date Timeline Showcase Logic - Firebase Edition
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    doc,
    updateDoc,
    deleteDoc,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyAXWAb-AQbM0-lmJqoOijvisx4ITNnoXjs",
    authDomain: "dnddate.firebaseapp.com",
    projectId: "dnddate",
    storageBucket: "dnddate.firebasestorage.app",
    messagingSenderId: "114423843808",
    appId: "1:114423843808:web:625dc2e7a98ebac0d57985",
    measurementId: "G-9322HTP0MP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// State Management
let dates = [];
let editingId = null;

// Real-time Listener
const datesCollection = collection(db, "dates");
// Order by creation ID (timestamp) descending to show newest first
const q = query(datesCollection, orderBy("id", "desc"));

onSnapshot(q, (snapshot) => {
    dates = snapshot.docs.map(doc => ({ ...doc.data(), firestoreId: doc.id }));
    renderTimeline();
});


// Helper: Generate Stars HTML
function generateStars(rating) {
    let html = '';
    for (let i = 0; i < Math.floor(rating); i++) {
        html += `<span class="material-symbols-outlined">star</span>`;
    }
    if (rating % 1 !== 0) {
        html += `<span class="material-symbols-outlined">star_half</span>`;
    }
    return html;
}

// Render Logic
function renderTimeline() {
    const container = document.getElementById('timeline-container');
    if (!container) return;

    if (dates.length === 0) {
        container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-20 text-on-surface-dark opacity-60">
        <span class="material-symbols-outlined text-6xl mb-4">auto_stories</span>
        <p class="text-xl font-medium">No memories yet.</p>
        <p class="text-sm">Click "Add New Date" to start your timeline.</p>
      </div>
    `;
        return;
    }

    container.innerHTML = dates.map((item, index) => {
        const isRight = index % 2 === 0;
        const justifyClass = isRight ? 'justify-end' : 'justify-start';
        const songLink = item.songLink || '#';
        const hasLink = songLink !== '#';

        return `
      <div class="relative flex items-start ${justifyClass} gap-6 sm:gap-12 mb-12 fade-in group/card">
        <div class="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-background-dark bg-primary z-10"></div>
        <div class="hidden sm:flex w-full"></div> 

        <div class="w-full sm:w-1/2 bg-surface-dark p-6 rounded-xl border border-white/10 shadow-lg hover:border-primary/50 transition-colors relative">
          
          <!-- Actions -->
          <div class="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/card:opacity-100 transition-opacity z-20">
            <button onclick="window.editDate('${item.firestoreId}')" class="p-1.5 rounded-full bg-black/40 text-on-surface-dark hover:bg-white/20 hover:text-white transition-colors" title="Edit">
                <span class="material-symbols-outlined text-sm">edit</span>
            </button>
            <button onclick="window.deleteDate('${item.firestoreId}')" class="p-1.5 rounded-full bg-black/40 text-on-surface-dark hover:bg-red-500/20 hover:text-red-400 transition-colors" title="Delete">
                <span class="material-symbols-outlined text-sm">delete</span>
            </button>
          </div>

          <p class="text-sm font-medium text-on-surface-dark">${item.date}</p>
          <h3 class="text-xl font-bold text-on-surface-dark-strong mt-1 pr-12">${item.title}</h3>
          
          <div class="mt-4 aspect-video w-full rounded-lg bg-center bg-no-repeat bg-cover bg-black/50" 
               style='background-image: url("${item.imageSrc}");'>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-semibold text-on-surface-dark-strong">His Rating</p>
              <div class="flex items-center gap-0.5 mt-1 text-accent">
                ${generateStars(item.ratingHis)}
              </div>
            </div>
            <div>
              <p class="text-sm font-semibold text-on-surface-dark-strong">Her Rating</p>
              <div class="flex items-center gap-0.5 mt-1 text-accent">
                ${generateStars(item.ratingHer)}
              </div>
            </div>
          </div>

          <div class="mt-4 flex items-center gap-3 rounded-lg bg-black/20 p-3 group cursor-pointer hover:bg-black/30 transition-colors"
               onclick="${hasLink ? `window.open('${songLink}', '_blank')` : ''}">
            <span class="material-symbols-outlined text-on-surface-dark text-2xl group-hover:text-primary transition-colors">music_note</span>
            <div class="flex-1">
              <p class="font-bold leading-tight text-on-surface-dark-strong">${item.songTitle || 'Unknown Track'}</p>
              <p class="text-sm leading-tight text-on-surface-dark">${item.songArtist || 'Unknown Artist'}</p>
            </div>
            ${hasLink ? `
            <a class="text-on-surface-dark-strong hover:text-primary transition-colors" href="${songLink}" target="_blank" onclick="event.stopPropagation()">
              <span class="material-symbols-outlined">play_circle</span>
            </a>` : ''}
          </div>
        </div>
      </div>
    `;
    }).join('');
}


// Image Compression Helper
function compressImage(base64Str, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = base64Str;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
    });
}

// Global window functions for HTML callbacks (needed due to module scope)
window.deleteDate = async (firestoreId) => {
    if (confirm('Are you sure you want to delete this memory?')) {
        await deleteDoc(doc(db, "dates", firestoreId));
    }
};

window.editDate = (firestoreId) => {
    const item = dates.find(d => d.firestoreId === firestoreId);
    if (!item) return;

    editingId = firestoreId;

    document.getElementById('input-title').value = item.title;

    // Parse Date for Input
    const d = new Date(item.date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    document.getElementById('input-date').value = `${yyyy}-${mm}-${dd}`;

    document.getElementById('input-song').value = item.songTitle;
    document.getElementById('input-artist').value = item.songArtist;
    document.getElementById('input-spotify').value = item.songLink;

    newDateData.imageSrc = item.imageSrc;
    document.getElementById('image-preview').style.backgroundImage = `url('${item.imageSrc}')`;
    document.getElementById('upload-placeholder').classList.add('hidden');

    newDateData.ratingHis = item.ratingHis;
    newDateData.ratingHer = item.ratingHer;
    updateStarDisplay('ratingHis', item.ratingHis);
    updateStarDisplay('ratingHer', item.ratingHer);

    updateModalState(true);

    const modal = document.getElementById('add-date-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
};


// Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Buttons are hooked up here
    setupModal();
    setupImagePreview();
    setupRatingInputs();
});

// Modal Logic
function toggleModal() {
    const modal = document.getElementById('add-date-modal');
    if (modal) {
        if (modal.classList.contains('hidden') && !editingId) {
            resetForm();
            updateModalState(false);
        }
        modal.classList.toggle('hidden');
        modal.classList.toggle('flex');
    }
}

function updateModalState(isEditing) {
    const title = document.querySelector('#add-date-modal h3');
    const btn = document.getElementById('save-date-btn');
    if (title) title.textContent = isEditing ? 'Edit Memory' : 'Add New Memory';
    if (btn) btn.textContent = isEditing ? 'Update Memory' : 'Save Memory';
}

// Form & State
let newDateData = {
    ratingHis: 0,
    ratingHer: 0,
    imageSrc: ''
};

function setupModal() {
    const addBtn = document.getElementById('add-date-btn');
    const mobileAddBtn = document.getElementById('mobile-add-date-btn');
    const closeBtn = document.getElementById('close-modal-btn');
    const cancelBtn = document.getElementById('cancel-modal-btn');
    const saveBtn = document.getElementById('save-date-btn');

    const openNew = () => {
        editingId = null;
        resetForm();
        updateModalState(false);
        const modal = document.getElementById('add-date-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    };

    const closeModal = () => {
        const modal = document.getElementById('add-date-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    };

    if (addBtn) addBtn.onclick = openNew;
    if (mobileAddBtn) mobileAddBtn.onclick = openNew;
    if (closeBtn) closeBtn.onclick = closeModal;
    if (cancelBtn) cancelBtn.onclick = closeModal;

    if (saveBtn) {
        saveBtn.onclick = async () => {
            const btn = document.getElementById('save-date-btn');
            const originalText = btn.textContent;
            btn.textContent = "Saving...";
            btn.disabled = true;

            try {
                const title = document.getElementById('input-title').value;
                const dateInput = document.getElementById('input-date').value;
                const songTitle = document.getElementById('input-song').value;
                const songArtist = document.getElementById('input-artist').value;
                const spotifyLink = document.getElementById('input-spotify').value;

                if (!title || !dateInput || !newDateData.imageSrc) {
                    alert('Please fill in the Title, Date, and upload an Image!');
                    btn.textContent = originalText;
                    btn.disabled = false;
                    return;
                }

                // Compress Image before Uploading
                // Check if it's already a compressed Base64 or a fresh large one
                // Simple heuristic: if it comes from fileReader (long string), compress it.
                // If it comes from existing edit (and we didn't change it), it's already in DB.
                // We'll re-compress everything just to be safe/consistent unless it's a URL (not base64)
                // But here we always store Base64.

                const compressedImage = await compressImage(newDateData.imageSrc);

                const [y, m, d] = dateInput.split('-').map(Number);
                const dateObj = new Date(y, m - 1, d);
                const dateString = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

                const itemData = {
                    title,
                    date: dateString,
                    imageSrc: compressedImage,
                    ratingHis: newDateData.ratingHis,
                    ratingHer: newDateData.ratingHer,
                    songTitle,
                    songArtist,
                    songLink: spotifyLink,
                    id: Date.now() // timestamp for sorting
                };

                if (editingId) {
                    await updateDoc(doc(db, "dates", editingId), itemData);
                } else {
                    await addDoc(collection(db, "dates"), itemData);
                }

                closeModal();
                resetForm();

            } catch (e) {
                console.error("Error adding document: ", e);
                alert("Error saving memory: " + e.message);
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        };
    }
}

function setupImagePreview() {
    const input = document.getElementById('image-upload');
    if (input) {
        input.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (event) {
                    newDateData.imageSrc = event.target.result;
                    const preview = document.getElementById('image-preview');
                    preview.style.backgroundImage = `url('${event.target.result}')`;
                    document.getElementById('upload-placeholder').classList.add('hidden');
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

function resetForm() {
    document.getElementById('input-title').value = '';
    document.getElementById('input-date').value = '';
    document.getElementById('input-song').value = '';
    document.getElementById('input-artist').value = '';
    const spotInput = document.getElementById('input-spotify');
    if (spotInput) spotInput.value = '';

    document.getElementById('image-preview').style.backgroundImage = '';
    document.getElementById('upload-placeholder').classList.remove('hidden');
    newDateData = { ratingHis: 0, ratingHer: 0, imageSrc: '' };
    updateStarDisplay('ratingHis', 0);
    updateStarDisplay('ratingHer', 0);
    editingId = null;
}

function setupRatingInputs() {
    const starContainers = document.querySelectorAll('.star-rating-input');
    starContainers.forEach(container => {
        const field = container.dataset.field;
        const stars = container.querySelectorAll('span');

        stars.forEach((star, index) => {
            star.onclick = () => {
                const rating = index + 1;
                newDateData[field] = rating;
                updateStarDisplay(field, rating);
            }
        });
    });
}

function updateStarDisplay(field, rating) {
    const container = document.querySelector(`.star-rating-input[data-field="${field}"]`);
    if (!container) return;
    const stars = container.querySelectorAll('span');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.innerText = 'star';
            star.classList.add('text-accent');
            star.classList.remove('text-on-surface-dark');
        } else {
            star.innerText = 'star_border';
            star.classList.add('text-on-surface-dark');
            star.classList.remove('text-accent');
        }
    });
}
