const detailsForm = document.getElementById('user-details-form');
const displayGrid = document.getElementById('profile-grid');
const modalOverlay = document.getElementById('profile-modal');
const closeModalBtn = document.getElementById('close-modal');
const editProfileBtn = document.getElementById('edit-profile-btn');
const deleteProfileBtn = document.getElementById('delete-profile-btn');
const formSubmitBtn = document.getElementById('form-submit-btn');
const formHeading = document.getElementById('form-heading');
const fileHelpText = document.getElementById('file-help-text');
const toastBox = document.getElementById('toast-notification');

let currentModalState = {};

const appScreens = {
    home: document.getElementById('screen-home'),
    create: document.getElementById('screen-create'),
    directory: document.getElementById('screen-directory')
};

const navItems = {
    home: document.getElementById('nav-home'),
    create: document.getElementById('nav-create'),
    directory: document.getElementById('nav-directory')
};

const triggerToast = (msg, alertType) => {
    toastBox.textContent = msg;
    toastBox.className = `toast-box toast-${alertType}`;
    
    setTimeout(() => {
        toastBox.classList.add('hidden-layer');
    }, 3000);
};

const renderScreen = (targetId) => {
    Object.values(appScreens).forEach(screen => screen.classList.add('hidden-layer'));
    Object.values(navItems).forEach(nav => nav.classList.remove('active-link'));
    
    appScreens[targetId].classList.remove('hidden-layer');
    navItems[targetId].classList.add('active-link');
};

navItems.home.addEventListener('click', (event) => { 
    event.preventDefault(); 
    renderScreen('home'); 
});

navItems.create.addEventListener('click', (event) => { 
    event.preventDefault(); 
    renderScreen('create'); 
    detailsForm.reset();
    document.getElementById('editRecordId').value = '';
    formHeading.textContent = 'New Profile Entry';
    formSubmitBtn.textContent = 'Generate Profile';
    fileHelpText.classList.add('hidden-layer');
    currentModalState = {}; 
});

navItems.directory.addEventListener('click', (event) => { 
    event.preventDefault(); 
    renderScreen('directory'); 
});

document.getElementById('cta-btn').addEventListener('click', () => {
    renderScreen('create');
});

const loadGridData = async () => {
    try {
        const apiRes = await fetch('/api/profiles/html');
        displayGrid.innerHTML = await apiRes.text();
    } catch (networkError) {
        console.error(networkError);
    }
};

document.addEventListener('DOMContentLoaded', loadGridData);

const convertFileToBase64 = (fileObj) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(fileObj);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
};

detailsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    
    const editId = document.getElementById('editRecordId').value;
    const fileInput = document.getElementById('profilePic');
    
    let processedImageData = currentModalState.pic || '';

    if (fileInput.files.length > 0) {
        try {
            processedImageData = await convertFileToBase64(fileInput.files[0]);
        } catch (err) {
            console.error('Image processing failed');
        }
    }
    
    const payload = {
        fullName: document.getElementById('fullName').value,
        shortBio: document.getElementById('shortBio').value,
        skillSet: document.getElementById('skillSet').value,
        socialUrl: document.getElementById('socialUrl').value,
        profilePic: processedImageData
    };

    const endpoint = editId ? `/api/profiles/${editId}` : '/api/profiles';
    const methodType = editId ? 'PUT' : 'POST';

    try {
        const response = await fetch(endpoint, {
            method: methodType,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (response.ok) {
            displayGrid.innerHTML = await response.text();
            detailsForm.reset();
            document.getElementById('editRecordId').value = '';
            formHeading.textContent = 'New Profile Entry';
            formSubmitBtn.textContent = 'Generate Profile';
            fileHelpText.classList.add('hidden-layer');
            renderScreen('directory');

            if (editId) {
                triggerToast('Profile updated successfully!', 'success');
            } else {
                triggerToast('Profile created successfully!', 'success');
            }
        }
    } catch (networkError) {
        console.error(networkError);
    }
});

displayGrid.addEventListener('click', (event) => {
    if (event.target.classList.contains('card-view-btn')) {
        event.preventDefault();
        const btn = event.target;
        
        currentModalState = {
            id: btn.getAttribute('data-id'),
            name: btn.getAttribute('data-name'),
            bio: btn.getAttribute('data-bio'),
            skills: btn.getAttribute('data-skills'),
            url: btn.getAttribute('data-url'),
            pic: btn.getAttribute('data-pic'),
            initials: btn.getAttribute('data-initials')
        };

        document.getElementById('modal-name').textContent = currentModalState.name;
        document.getElementById('modal-bio').textContent = currentModalState.bio;
        document.getElementById('modal-social-link').href = currentModalState.url;
        
        const avatarWrapper = document.getElementById('modal-avatar-wrapper');
        if (currentModalState.pic) {
            avatarWrapper.innerHTML = `<img src="${currentModalState.pic}" class="card-avatar large-avatar img-avatar">`;
        } else {
            avatarWrapper.innerHTML = `<div class="card-avatar large-avatar">${currentModalState.initials}</div>`;
        }

        const skillsContainer = document.getElementById('modal-skills');
        skillsContainer.innerHTML = '';
        const rawSkills = currentModalState.skills.split(',');
        
        rawSkills.forEach(skill => {
            const trimmed = skill.trim();
            if (trimmed) {
                const span = document.createElement('span');
                span.className = 'badge';
                span.textContent = trimmed;
                skillsContainer.appendChild(span);
            }
        });

        modalOverlay.classList.remove('hidden-layer');
    }
});

closeModalBtn.addEventListener('click', () => {
    modalOverlay.classList.add('hidden-layer');
});

modalOverlay.addEventListener('click', (event) => {
    if (event.target === modalOverlay) {
        modalOverlay.classList.add('hidden-layer');
    }
});

editProfileBtn.addEventListener('click', () => {
    modalOverlay.classList.add('hidden-layer');
    renderScreen('create');
    
    document.getElementById('editRecordId').value = currentModalState.id;
    document.getElementById('fullName').value = currentModalState.name;
    document.getElementById('shortBio').value = currentModalState.bio;
    document.getElementById('skillSet').value = currentModalState.skills;
    document.getElementById('socialUrl').value = currentModalState.url;
    
    document.getElementById('profilePic').value = '';
    
    formHeading.textContent = 'Edit Profile Entry';
    formSubmitBtn.textContent = 'Update Profile';
    fileHelpText.classList.remove('hidden-layer');
});

deleteProfileBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to permanently delete this profile?')) {
        try {
            const response = await fetch(`/api/profiles/${currentModalState.id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                displayGrid.innerHTML = await response.text();
                modalOverlay.classList.add('hidden-layer');
                triggerToast('Profile deleted successfully!', 'danger');
            }
        } catch (networkError) {
            console.error(networkError);
        }
    }
});