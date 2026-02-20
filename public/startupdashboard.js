
window.addEventListener("DOMContentLoaded", async () => {
    try {
        const res = await fetch("/api/profile");
        const result = await res.json();

        if (!result.success || !result.profile.length) return;

        const data = result.profile; // Array of startups (with user name)

        // --- PART A: UPDATE PROFILE HEADER/SIDEBAR ---
        const founderName = data[0].name || "User";
        document.getElementById("profileName").textContent = founderName;

        // Set Avatar Initials
        document.getElementById("profileAvatar").textContent = founderName
            .split(" ").map(n => n[0]).join("").toUpperCase();

        // Stats
        document.getElementById("startupCount").textContent = data[0].startup_name ? data.length : 0;

        const totalFunding = data.reduce((sum, item) => sum + (Number(item.funding_required) || 0), 0);
        document.getElementById("fundingSeeking").textContent = "₹" + totalFunding.toLocaleString('en-IN');


        // --- PART B: GENERATE STARTUP CARDS ---
        const container = document.getElementById("startupsContainer");
        container.innerHTML = ""; // Clear loader

        // Only create cards if the user actually has a startup (LEFT JOIN returns nulls otherwise)
        if (data[0].startup_name) {
            data.forEach(startup => {
                const card = `
          <div class="startup-card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <div class="startup-logo" style="background: linear-gradient(135deg, #1e4d8c, #2563b0);">🚀</div>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-ghost" onclick="openEditModal(${startup.id})">Edit</button>
                <button class="btn btn-outline" onclick="openViewModal(${startup.id})">View</button>
              </div>
            </div>
            <div class="startup-name" style="margin-top:12px;">${startup.startup_name}</div>
            <div class="startup-sector">${startup.sector} · ${startup.stage}</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin: 14px 0;">
              <div class="stat-box">
                <small>Seeking</small>
                <div>₹${Number(startup.funding_required).toLocaleString('en-IN')}</div>
              </div>
              <div class="stat-box">
                <small>Equity</small>
                <div>${startup.equity_offered}%</div>
              </div>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:10%"></div></div>
          </div>`;
                container.innerHTML += card;
            });
        } else {
            container.innerHTML = "<p>No startups found. Create your first one!</p>";
        }

    } catch (err) {
        console.error("Critical Frontend Error:", err);
    }
});


// Modified DOMContentLoaded to store results
window.addEventListener("DOMContentLoaded", async () => {
    const res = await fetch("/api/profile");
   
    const result = await res.json();
    if (result.success) {
        allStartups = result.profile; // Save data globally
        renderCards(allStartups);
    }
});
 let allStartups = []; // Global variable to store fetched data
function openViewModal(id) {
    const startup = allStartups.find(s => s.id === id);
    populateModal(startup, true); // true = Read Only
}

function openEditModal(id) {
    const startup = allStartups.find(s => s.id === id);
    populateModal(startup, false); // false = Editable
}

function populateModal(data, isReadOnly) {
    document.getElementById("startupModal").style.display = "flex";
    document.getElementById("editId").value = data.id;
    
    // ONLY list fields that actually exist in your HTML modal
    const fields = [
        'startup_name', 
        'sector', 
        'stage', 
        'funding_required', 
        'problem_statement', 
        'solution', 
        'website'
    ]; 

    fields.forEach(f => {
        const input = document.getElementById(`field_${f}`);
        if (input) { // <--- ADD THIS CHECK to prevent the error
            input.value = data[f] || "";
            input.disabled = isReadOnly; // Use .disabled instead of .readOnly for better UI
        }
    });

    document.getElementById("saveBtn").style.display = isReadOnly ? "none" : "block";
    document.getElementById("modalTitle").textContent = isReadOnly ? "View Startup" : "Edit Startup";
}

// Add this helper to close the modal
function closeModal() {
    document.getElementById("startupModal").style.display = "none";
}

async function saveChanges() {
    const formData = new FormData(document.getElementById("startupForm"));
    const data = Object.fromEntries(formData.entries());
    const startupId = document.getElementById("editId").value;

    const res = await fetch(`/api/startup/update/${startupId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });

    const result = await res.json();
    if (result.success) {
        alert("Startup updated successfully!");
        location.reload();
    }
}
function renderCards(startups) {
    const container = document.getElementById("startupsContainer");
    if (!container) return;
    
    container.innerHTML = ""; // Clear loader/old cards

    // Filter out rows that might be empty due to the LEFT JOIN (no startup created yet)
    const validStartups = startups.filter(s => s.startup_name);

    if (validStartups.length === 0) {
        container.innerHTML = "<p class='no-data'>No startups found. Create your first one!</p>";
        return;
    }

    validStartups.forEach(startup => {
        const card = `
            <div class="startup-card">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div class="startup-logo" style="background: linear-gradient(135deg, #1e4d8c, #2563b0);">🚀</div>
                    <div style="display:flex; gap:6px;">
                        <button class="btn btn-ghost" onclick="openEditModal(${startup.id})">Edit</button>
                        <button class="btn btn-outline" onclick="openViewModal(${startup.id})">View</button>
                    </div>
                </div>
                <div class="startup-name" style="margin-top:12px;">${startup.startup_name}</div>
                <div class="startup-sector">${startup.sector || 'N/A'}</div>
                <div class="startup-meta">
                    <span class="stage-pill">${startup.stage || 'Idea'}</span>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:15px;">
                    <div class="stat-box">
                        <div style="font-size:10px; color:gray;">Seeking</div>
                        <div style="font-weight:bold;">₹${Number(startup.funding_required || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <div class="stat-box">
                        <div style="font-size:10px; color:gray;">Equity</div>
                        <div style="font-weight:bold;">${startup.equity_offered || 0}%</div>
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}
const pageTitles = {
    'dashboard': 'Dashboard',
    'my-startups': 'My Startups',
    'add-startup': 'Add Startup',
    'investors': 'Matched Investors',
    'notifications': 'Notifications'
};

function showPage(pageId, navEl) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    document.getElementById('page-' + pageId).classList.add('active');
    document.getElementById('pageTitle').textContent = pageTitles[pageId] || '';

    if (navEl) {
        navEl.classList.add('active');
    } else {
        document.querySelectorAll('.nav-item').forEach(n => {
            if (n.textContent.trim().includes(pageTitles[pageId]?.split(' ')[0])) {
                n.classList.add('active');
            }
        });
    }

    closeSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('show');
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
}

function updateCharCount(el, countId, max) {
    const count = el.value.length;
    document.getElementById(countId).textContent = count;
    if (count > max) { el.value = el.value.substring(0, max); document.getElementById(countId).textContent = max; }
}
let createStartupbtn = document.getElementById('createStartupbtn');
createStartupbtn.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    btn.textContent = '✓ Submitted!';
    btn.style.background = 'linear-gradient(135deg, #065f46, #10b981)';
    btn.disabled = true;
    setTimeout(() => {
        showPage('my-startups', null);
        btn.textContent = 'Submit Startup 🚀';
        btn.style.background = '';
        btn.disabled = false;
    }, 1800);
    const data = {
        startup_name: document.getElementById("startup_name").value,
        sector: document.getElementById("sector").value,
        sub_sector: document.getElementById("sub_sector").value,
        stage: document.getElementById("stage").value,
        team_size: document.getElementById("team_size").value,
        funding_required: document.getElementById("funding_required").value,
        equity_offered: document.getElementById("equity_offered").value,
        funding_round: document.getElementById("funding_round").value,
        previous_funding: document.getElementById("previous_funding").value,
        target_audience: document.getElementById("target_audience").value,
        current_users: document.getElementById("current_users").value,
        monthly_revenue: document.getElementById("monthly_revenue").value,
        revenue_model: document.getElementById("revenue_model").value,
        achievements: document.getElementById("achievements").value,
        problem_statement: document.getElementById("problem_statement").value,
        solution: document.getElementById("solution").value,
        unique_value: document.getElementById("unique_value").value,
        pitch_video_url: document.getElementById("pitch_video_url").value,
        website: document.getElementById("website").value
    };

    try {
        const res = await fetch("/create-startup", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (result.success) {
            alert("Startup profile created successfully!");
            window.location.href = "/startup_dashboard.html";
        } else {
            alert("Error creating startup");
        }

    } catch (err) {
        console.error(err);
        alert("Server error");
    }
})
