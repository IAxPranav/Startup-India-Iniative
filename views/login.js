let login = document.getElementById("login-form")
login.addEventListener("submit", async (e) => {
    e.preventDefault();
    let data = {
        username: document.getElementById('username').value,
        password: document.getElementById('password').value
    }
    const res = await fetch("/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
    const result = await res.json();
    if (result.success) {
        if (result.role === "startup") {
            window.location.href = "startup_dashboard.html";
        } else {
            window.location.href = "investor_dashboard.html";
        }
    } else {
        alert(result.message);
    }
})