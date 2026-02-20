// Simple tab and form toggling
const tabUser = document.getElementById('tab-user');
const tabInvestor = document.getElementById('tab-investor');
const formStartup = document.getElementById('form-startup');
const formInvestor = document.getElementById('form-investor');
const btnShowInvestor = document.getElementById('showInvestor');
const btnShowStartup = document.getElementById('showStartup');

function showStartup() {
    tabUser.classList.add('active'); tabUser.setAttribute('aria-selected', 'true');
    tabInvestor.classList.remove('active'); tabInvestor.setAttribute('aria-selected', 'false');
    formStartup.classList.remove('hidden'); formInvestor.classList.add('hidden');
}
function showInvestor() {
    tabInvestor.classList.add('active'); tabInvestor.setAttribute('aria-selected', 'true');
    tabUser.classList.remove('active'); tabUser.setAttribute('aria-selected', 'false');
    formInvestor.classList.remove('hidden'); formStartup.classList.add('hidden');
}



tabUser.addEventListener('click', showStartup);
tabInvestor.addEventListener('click', showInvestor);
btnShowInvestor.addEventListener('click', showInvestor);
btnShowStartup.addEventListener('click', showStartup);

// Password confirmation helper
function addPasswordCheck(passId, confirmId, form) {
    const pass = document.getElementById(passId);
    const conf = document.getElementById(confirmId);
    form.addEventListener('submit', (e) => {
        if (pass && conf && pass.value !== conf.value) {
            e.preventDefault();
            conf.setCustomValidity('Passwords do not match');
            conf.reportValidity();
            return false;
        }
        if (conf) conf.setCustomValidity('');
    });
    [pass, conf].forEach(el => el && el.addEventListener('input', () => el.setCustomValidity('')));
}

addPasswordCheck('password', 'confirmPassword', formStartup);
addPasswordCheck('inv-password', 'inv-confirm', formInvestor);

[tabUser, tabInvestor].forEach(tab => {
    tab.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault(); tab.click();
        }
    });
});

// Activate correct form based on query parameter: ?role=investor or ?role=startup
(function () {
    try {
        const params = new URLSearchParams(window.location.search);
        const role = (params.get('role') || '').toLowerCase();
        if (role === 'investor') showInvestor();
        else if (role === 'startup') showStartup();
    } catch (e) {

    }
})();

// let StartupProfileSubmit = document.getElementById("form-startup");
// StartupProfileSubmit.addEventListener("submit", async (e) => {
//     e.preventDefault();
//     console.log("submit");
//     let fullName =
//         document.getElementById("firstName").value + " " +
//         document.getElementById("middleName").value + " " +
//         document.getElementById("surname").value;

//     const data = {
//         name: fullName.trim(),
//         username: document.getElementById("username").value,
//         email: document.getElementById("email").value,
//         password: document.getElementById("password").value,
//         phone: document.getElementById("phone").value,
//         city: document.getElementById("city").value,
//         company_name: document.getElementById("company").value,
//         role: "startup",
//         niches: document.getElementById("selected-niches-hidden").value
//     };
//     const res = await fetch("/api/register", {
//         method: "POST",
//         headers: {
//             "Content-Type": "application/json"
//         },
//         body: JSON.stringify(data)
//     });

//     const result = await res.json();

//     // if (result.success) {
//     //     if (result.role === "startup") {
//     //         window.location.href = "startup_dashboard.html";
//     //     } else if (result.role === "investor") {
//     //         window.location.href = "investor_dashboard.html";
//     //     }
//     // }
//     // else {
//     //     alert(result.message);
//     // }
//     // Replace the current success response with this:
//     res.json({
//         success: true,
//         message: "User registered successfully",
//         role: role // Add this so the frontend knows where to redirect
//     });
// })
let StartupProfileSubmit = document.getElementById("form-startup");
StartupProfileSubmit.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    let fullName =
        document.getElementById("firstName").value + " " +
        document.getElementById("middleName").value + " " +
        document.getElementById("surname").value;

    const data = {
        name: fullName.trim(),
        username: document.getElementById("username").value,
        email: document.getElementById("email").value,
        password: document.getElementById("password").value, 
        phone: document.getElementById("phone").value,
        city: document.getElementById("city").value,
        company_name: document.getElementById("company").value,
        role: "startup",
        niches: document.getElementById("selected-niches-hidden").value
    };

    try {
        const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (result.success) {
            alert("Registration Successful!");
            // Use the role returned by the server to redirect
            if (result.role === "startup") {
                window.location.href = "startup_dashboard.html";
            } else {
                window.location.href = "investor_dashboard.html";
            }
        } else {
            alert("Error: " + result.message);
        }
    } catch (err) {
        console.error("Fetch error:", err);
        alert("Failed to connect to server.");
    }
});
let InvestorProfileSubmit = document.getElementById('form-investor');
InvestorProfileSubmit.addEventListener("submit", async (e) => {
    e.preventDefault();
    console.log("submit");
    let fullName =
        document.getElementById("inv-firstName").value + " " +
        document.getElementById("inv-middleName").value + " " +
        document.getElementById("inv-surname").value;
    const data = {
        full_name: fullName.trim(),
        username: document.getElementById("inv-userName").value,
        email: document.getElementById("inv-email").value,
        password: document.getElementById("inv-confirmPassword").value,
        phone: document.getElementById("inv-phone").value,
        city: document.getElementById("inv-city").value,
        company_name: document.getElementById("fundName").value,  // also fix: was inv-company (doesn't exist)
        role: "investor",
        niches: document.getElementById("inv-selected-niches-hidden").value  // ← ADD THIS
    };
    const res = await fetch("/api/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await res.json();
    if (result.success) {
        alert("Account Created Successfully");
        window.location.href = "investor_dashboard.html";
    } else {
        alert(result.message);
    }
})

let selectedNiches = [];

const nicheContainer = document.getElementById('startup-niches');
const hiddenInput = document.getElementById('selected-niches-hidden');
const customInput = document.getElementById('custom-niche-input');
const addBtn = document.getElementById('add-niche-btn');

// Investor niche handling
let selectedInvestorNiches = [];
const invNicheContainer = document.getElementById('investor-niches');
const invHiddenInput = document.getElementById('inv-selected-niches-hidden');
const invCustomInput = document.getElementById('inv-custom-niche-input');
const invAddBtn = document.getElementById('inv-add-niche-btn');

function updateInvestorNicheStorage() {
    invHiddenInput.value = selectedInvestorNiches.join(',');
}

invNicheContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('niche-chip')) {
        const val = e.target.getAttribute('data-value');
        if (selectedInvestorNiches.includes(val)) {
            selectedInvestorNiches = selectedInvestorNiches.filter(n => n !== val);
            e.target.classList.remove('selected');
        } else {
            selectedInvestorNiches.push(val);
            e.target.classList.add('selected');
        }
        updateInvestorNicheStorage();
    }
});

invAddBtn.addEventListener('click', () => {
    const val = invCustomInput.value.trim();
    if (val && !selectedInvestorNiches.includes(val)) {
        selectedInvestorNiches.push(val);
        const newChip = document.createElement('div');
        newChip.className = 'niche-chip selected';
        newChip.setAttribute('data-value', val);
        newChip.textContent = val;
        invNicheContainer.appendChild(newChip);
        invCustomInput.value = '';
        updateInvestorNicheStorage();
    }
});
function updateNicheStorage() {
    hiddenInput.value = selectedNiches.join(',');
}
function addCustomNiche() {
    const val = customInput.value.trim();
    if (val && !selectedNiches.includes(val)) {
        selectedNiches.push(val);

        // Create the physical chip in UI
        const newChip = document.createElement('div');
        newChip.className = 'niche-chip selected';
        newChip.setAttribute('data-value', val);
        newChip.textContent = val;
        nicheContainer.appendChild(newChip);

        customInput.value = ''; // Clear input
        updateNicheStorage();
    }
}

// Trigger add on button click or 'Enter' key
addBtn.addEventListener('click', addCustomNiche);
customInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault(); // Stop form from submitting
        addCustomNiche();
    }
});
nicheContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('niche-chip')) {
        const val = e.target.getAttribute('data-value');
        if (selectedNiches.includes(val)) {
            selectedNiches = selectedNiches.filter(n => n !== val);
            e.target.classList.remove('selected');
        } else {
            selectedNiches.push(val);
            e.target.classList.add('selected');
        }
        updateNicheStorage();
    }
});