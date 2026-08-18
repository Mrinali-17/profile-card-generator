const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const appPort = process.env.PORT || 3000;
const databaseFile = path.join(__dirname, 'data', 'profiles.json');

app.use(express.json({ limit: '10mb' })); 
app.use(express.static('public')); 

const fetchProfileData = () => {
    try {
        const fileContent = fs.readFileSync(databaseFile, 'utf8');
        return JSON.parse(fileContent);
    } catch (error) {
        return [];
    }
};

const writeProfileData = (profileRecords) => {
    fs.writeFileSync(databaseFile, JSON.stringify(profileRecords, null, 2));
};

const buildCardTemplate = (userData) => {
    const nameParts = userData.fullName.split(' ');
    let userInitials = '';
    
    for (let i = 0; i < nameParts.length && i < 2; i++) {
        userInitials += nameParts[i][0];
    }
    userInitials = userInitials.toUpperCase();

    const skillItems = userData.skillSet.split(',');
    let tagsHtml = '';
    
    for (let i = 0; i < skillItems.length; i++) {
        const trimmedSkill = skillItems[i].trim();
        if (trimmedSkill) {
            tagsHtml += `<span class="badge">${trimmedSkill}</span>`;
        }
    }

    const safeName = userData.fullName.replace(/"/g, '&quot;');
    const safeBio = userData.shortBio.replace(/"/g, '&quot;');
    const safeSkills = userData.skillSet.replace(/"/g, '&quot;');
    const safeUrl = (userData.socialUrl || '').replace(/"/g, '&quot;');
    const safePic = (userData.profilePic || '');

    let avatarHtml = `<div class="card-avatar">${userInitials}</div>`;
    if (userData.profilePic) {
        avatarHtml = `<img src="${safePic}" class="card-avatar img-avatar">`;
    }

    return `
        <div class="user-card" id="card-${userData.id}">
            ${avatarHtml}
            <h3>${userData.fullName}</h3>
            <p class="card-desc">${userData.shortBio}</p>
            <div class="badges-wrapper">${tagsHtml}</div>
            <button class="card-view-btn" 
                data-id="${userData.id}"
                data-name="${safeName}" 
                data-bio="${safeBio}" 
                data-skills="${safeSkills}" 
                data-url="${safeUrl}"
                data-pic="${safePic}"
                data-initials="${userInitials}">
                View Profile
            </button>
        </div>
    `;
};

const generateAllCards = () => {
    const allUsers = fetchProfileData();
    let finalMarkup = '';
    
    for (let j = 0; j < allUsers.length; j++) {
        finalMarkup += buildCardTemplate(allUsers[j]);
    }
    return finalMarkup;
};

app.get('/api/profiles/html', (req, res) => {
    res.send(generateAllCards());
});

app.post('/api/profiles', (req, res) => {
    const { fullName, shortBio, skillSet, socialUrl, profilePic } = req.body;
    
    if (!fullName || !shortBio || !skillSet || !socialUrl) {
        return res.status(400).send('Missing fields');
    }

    const currentUsers = fetchProfileData();
    const recordId = Date.now().toString();
    const newUserRecord = { id: recordId, fullName, shortBio, skillSet, socialUrl, profilePic };
    
    currentUsers.unshift(newUserRecord); 
    writeProfileData(currentUsers);

    res.send(generateAllCards());
});

app.put('/api/profiles/:id', (req, res) => {
    const { fullName, shortBio, skillSet, socialUrl, profilePic } = req.body;
    const currentUsers = fetchProfileData();
    const targetIndex = currentUsers.findIndex(user => user.id === req.params.id);
    
    if (targetIndex > -1) {
        currentUsers[targetIndex] = { ...currentUsers[targetIndex], fullName, shortBio, skillSet, socialUrl, profilePic };
        writeProfileData(currentUsers);
    }
    
    res.send(generateAllCards());
});

app.delete('/api/profiles/:id', (req, res) => {
    const currentUsers = fetchProfileData();
    const updatedUsers = currentUsers.filter(user => user.id !== req.params.id);
    writeProfileData(updatedUsers);
    res.send(generateAllCards());
});

app.listen(appPort, () => {
    console.log(`Server started on port ${appPort}`);
});