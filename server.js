import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2";
import nodemailer from "nodemailer";
import crypto from "crypto";
import session from "express-session";

const app = express();
app.use(express.static("views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: "secretkey",
  resave: false,
  saveUninitialized: false
}));
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Pranav@2008",
  database: "startup_portal"
});
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "pranavingulkar@gmail.com",
    pass: "Pranav2008" 
  }
});
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "public")));

app.get('/investor-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/investor_dashboard.html'));
});

app.get('/api/investor-profile', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false, message: 'Not logged in' });
  const userId = req.session.userId;
  db.query('SELECT * FROM investor_profiles WHERE user_id = ?', [userId], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB error' });
    if (results.length === 0) return res.json({ success: true, profile: null });
    res.json({ success: true, profile: results[0] });
  });
});

app.post('/api/investor-profile', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false, message: 'Not logged in' });
  const userId = req.session.userId;
  const { stage, sectors, min_investment, max_investment } = req.body;
  const sectorsStr = Array.isArray(sectors) ? sectors.join(',') : (sectors || null);
  // Try update, else insert
  db.query('SELECT id FROM investor_profiles WHERE user_id = ?', [userId], (err, rows) => {
    if (err) return res.status(500).json({ success: false });
    if (rows.length) {
      db.query('UPDATE investor_profiles SET stage=?, sectors=?, min_investment=?, max_investment=? WHERE user_id=?', [stage,sectorsStr,min_investment,max_investment,userId], (e)=>{
        if (e) return res.status(500).json({ success:false });
        res.json({ success:true });
      });
    } else {
      db.query('INSERT INTO investor_profiles (user_id, stage, sectors, min_investment, max_investment) VALUES (?,?,?,?,?)', [userId,stage,sectorsStr,min_investment,max_investment], (e)=>{
        if (e) return res.status(500).json({ success:false });
        res.json({ success:true });
      });
    }
  });
});

app.get('/api/matched-startups', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false, message: 'Not logged in' });
  const userId = req.session.userId;
  console.log('Fetching matched startups for user', userId);
  db.query('SELECT * FROM investor_profiles WHERE user_id = ?', [userId], (err, prefs) => {
    if (err) { console.error('DB error fetching investor_profiles:', err); return res.status(500).json({ success: false, message: 'DB error' }); }
    const p = prefs[0] || {};
    // normalize sectors to array
    let sectors = [];
    if (p.sectors) {
      if (Array.isArray(p.sectors)) sectors = p.sectors;
      else if (typeof p.sectors === 'string') sectors = p.sectors.split(',').map(s=>s.trim()).filter(Boolean);
    }
    const preferences = {
      stage: p.stage || null,
      sectors: sectors,
      min_investment: p.min_investment,
      max_investment: p.max_investment
    };

    db.query('SELECT s.*, u.name as founder_name FROM startups s JOIN users u ON s.founder_id = u.id', (err2, startups) => {
      if (err2) { console.error('DB error fetching startups:', err2); return res.status(500).json({ success: false, message: 'DB error' }); }
      try {
        const scored = startups.map(s => {
          let score = 50;
          if (preferences.sectors && preferences.sectors.length && s.sector && preferences.sectors.includes(s.sector)) score += 25;
          if (preferences.stage && s.stage && preferences.stage === s.stage) score += 15;
          try{
            const min = Number(preferences.min_investment) || 0;
            const max = Number(preferences.max_investment) || Infinity;
            const funding = Number(s.funding_required) || 0;
            if(funding >= min && funding <= max) score += 10;
          }catch(e){}
          if (score > 100) score = 100;
          return { ...s, founder_name: s.founder_name, match_score: Math.round(score) };
        });
        scored.sort((a,b)=>b.match_score - a.match_score);
        res.json({ success: true, startups: scored });
      } catch (e) {
        console.error('Error computing match scores:', e);
        res.status(500).json({ success: false, message: 'Server error' });
      }
    });
  });
});

// GET startup details
app.get('/api/startup/:id', (req, res) => {
  const id = req.params.id;
  db.query('SELECT s.*, u.name as founder_name, u.email as founder_email FROM startups s JOIN users u ON s.founder_id = u.id WHERE s.id = ?', [id], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: 'DB error' });
    if (!rows.length) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, startup: rows[0] });
  });
});

// Start conversation (create or return existing)
app.post('/api/conversations', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const investorId = req.session.userId;
  const { startup_id } = req.body;
  if (!startup_id) return res.status(400).json({ success: false });
  // Check if conversation exists
  db.query('SELECT * FROM conversations WHERE investor_id = ? AND startup_id = ?', [investorId, startup_id], (err, rows) => {
    if (err) { console.error('DB error checking conversation:', err); return res.status(500).json({ success: false }); }
    if (rows.length) return res.json({ success: true, id: rows[0].id });
    db.query('INSERT INTO conversations (investor_id, startup_id, created_at) VALUES (?,?,NOW())', [investorId, startup_id], (e, result) => {
      if (e) { console.error('DB error creating conversation:', e); return res.status(500).json({ success: false }); }
      res.json({ success: true, id: result.insertId });
    });
  });
});

// Create connection request
app.post('/api/connection-request', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const investorId = req.session.userId;
  const { startup_id, message } = req.body;
  db.query('INSERT INTO connection_requests (investor_id, startup_id, message, status, created_at) VALUES (?,?,?,?,NOW())', [investorId, startup_id, message || '', 'pending'], (err) => {
    if (err) { console.error('DB error inserting connection_request:', err); return res.status(500).json({ success: false }); }
    res.json({ success: true });
  });
});

// List conversations for logged-in investor
app.get('/api/conversations', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const investorId = req.session.userId;
  db.query(
    `SELECT c.id, c.startup_id, s.startup_name, s.sector, s.stage, u.name as founder_name,
            (SELECT message FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message,
            (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_at
     FROM conversations c
     JOIN startups s ON s.id = c.startup_id
     JOIN users u ON u.id = s.founder_id
     WHERE c.investor_id = ?
     ORDER BY last_at DESC`,
    [investorId],
    (err, rows) => {
      if (err) { console.error('DB error fetching conversations:', err); return res.status(500).json({ success: false }); }
      res.json({ success: true, conversations: rows });
    }
  );
});

// Get messages for a conversation
app.get('/api/conversations/:id/messages', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const convId = req.params.id;
  db.query('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC', [convId], (err, rows) => {
    if (err) { console.error('DB error fetching messages:', err); return res.status(500).json({ success: false }); }
    res.json({ success: true, messages: rows });
  });
});

// Post a message in a conversation
app.post('/api/conversations/:id/messages', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const convId = req.params.id;
  const senderId = req.session.userId;
  const { message } = req.body;
  if (!message) return res.status(400).json({ success: false });
  db.query('INSERT INTO messages (conversation_id, sender_id, sender_role, message, created_at) VALUES (?,?,?,?,NOW())', [convId, senderId, 'investor', message], (err, result) => {
    if (err) { console.error('DB error inserting message:', err); return res.status(500).json({ success: false }); }
    res.json({ success: true, id: result.insertId });
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views/welcome.html"));
});

app.get("/register", (req, res) => {
  res.sendFile(path.join(__dirname, "views/register.html"));
});

app.get("/register", (req, res) => {
  res.redirect("/createProfile.html");
});
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE username = ?",
    [username],
    (err, results) => {

      if (err) {
        return res.json({ success: false, message: "Server error" });
      }

      if (results.length === 0) {
        return res.json({ success: false, message: "User not found" });
      }

      const user = results[0];

      if (password !== user.password) {
        return res.json({ success: false, message: "Invalid password" });
      }

      // ✅ SAVE USER ID IN SESSION
      req.session.userId = user.id;
      req.session.role = user.role;

      res.json({
        success: true,
        role: user.role
      });
    }
  );
});
app.get("/register/investor", (req, res) => {
  res.redirect("/createProfile.html");
});

app.post("/api/register", async (req, res) => {
    const { name, username, email, password, phone, city, company_name, role, niches } = req.body;

    const sql = `INSERT INTO users 
                 (name, username, email, password, phone_number, city, company_name, role, niches) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  
    db.query(sql, [name, username, email, password, phone, city, company_name, role, niches], (err, result) => {
        if (err) {
            console.error("DB Error:", err);
            return res.status(500).json({ success: false, message: err.sqlMessage });
        }
        
        // Return success AND the role
      // Set session so user is logged in immediately after registering
      try {
        req.session.userId = result.insertId;
        req.session.role = role;
      } catch (e) {
        console.error('Session set error:', e);
      }

      res.json({ 
        success: true, 
        message: "User registered successfully", 
        role: role 
      });
    });
});
// ═══════════════════════════════════════════════════════════════════
// ADD THESE ROUTES TO YOUR server.js
// ═══════════════════════════════════════════════════════════════════

// 1. Serve the messages page
app.get('/messages', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/messages.html'));
});

// 2. Founder: list their conversations
app.get('/api/founder/conversations', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const founderId = req.session.userId;

  db.query(
    `SELECT c.id, c.startup_id, c.investor_id,
            s.startup_name, s.sector, s.stage,
            u_inv.name as investor_name,
            u_founder.name as founder_name,
            (SELECT message FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message,
            (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_at
     FROM conversations c
     JOIN startups s ON s.id = c.startup_id
     JOIN users u_inv ON u_inv.id = c.investor_id
     JOIN users u_founder ON u_founder.id = s.founder_id
     WHERE s.founder_id = ?
     ORDER BY last_at DESC`,
    [founderId],
    (err, rows) => {
      if (err) { console.error('DB error:', err); return res.status(500).json({ success: false }); }
      res.json({ success: true, conversations: rows });
    }
  );
});

// 3. REPLACE the existing POST /api/conversations/:id/messages with this
//    (auto-detects role from session instead of hardcoding 'investor')
app.post('/api/conversations/:id/messages', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const convId = req.params.id;
  const senderId = req.session.userId;
  const { message } = req.body;
  if (!message) return res.status(400).json({ success: false });

  const role = req.session.role || 'investor'; // uses session role set at login

  db.query(
    'INSERT INTO messages (conversation_id, sender_id, sender_role, message, created_at) VALUES (?,?,?,?,NOW())',
    [convId, senderId, role, message],
    (err, result) => {
      if (err) { console.error('DB error inserting message:', err); return res.status(500).json({ success: false }); }
      res.json({ success: true, id: result.insertId });
    }
  );
});
app.get("/api/profile", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, message: "Not logged in" });
  }

  const userId = req.session.userId;


  const sql = `
    SELECT u.name, s.* FROM users u
    LEFT JOIN startups s ON u.id = s.founder_id
    WHERE u.id = ?`;

  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }


    return res.json({
      success: true,
      profile: results 
    });
  });
});
app.post("/forgot-password", (req, res) => {

  const { email } = req.body;

  db.query(
    "SELECT * FROM users WHERE email = ?",
    [email],
    (err, results) => {

      if (results.length === 0) {
        return res.json({ message: "Email not found" });
      }

      const token = crypto.randomBytes(32).toString("hex");

      db.query(
        "UPDATE users SET reset_token = ? WHERE email = ?",
        [token, email]
      );

      const resetLink = `http://localhost:3000/reset-password/${token}`;

      transporter.sendMail({
        to: email,
        subject: "Password Reset",
        html: `
          <h3>Click below to reset password</h3>
          <a href="${resetLink}">${resetLink}</a>
        `
      });

      res.json({ message: "Reset link sent to email" });
    }
  );
});

app.post("/create-startup", (req, res) => {

  if (!req.session.userId) {
    return res.status(401).json({ message: "Not logged in" });
  }

  const founderId = req.session.userId;

  const {
    startup_name,
    sector,
    industry,
    sub_sector,
    stage,
    team_size,
    funding_required,
    equity_offered,
    funding_round,
    previous_funding,
    target_audience,
    current_users,
    monthly_revenue,
    revenue_model,
    achievements,
    problem_statement,
    solution,
    unique_value,
    pitch_video_url,
    website
  } = req.body;

  db.query(
    `INSERT INTO startups 
    (founder_id, startup_name, sector, sub_sector, stage, team_size,
     funding_required, equity_offered, funding_round, previous_funding,
     target_audience, current_users, monthly_revenue, revenue_model,
     achievements, problem_statement, solution, unique_value,
     pitch_video_url, website)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      founderId,
      startup_name,
      sector,
      sub_sector,
      stage,
      team_size,
      funding_required,
      equity_offered,
      funding_round,
      previous_funding,
      target_audience,
      current_users,
      monthly_revenue,
      revenue_model,
      achievements,
      problem_statement,
      solution,
      unique_value,
      pitch_video_url,
      website
    ],
    (err) => {
      if (err) {
        console.log("DB ERROR:", err);
        return res.json({ success: false, message: "Database error" });
      }

      res.json({ success: true });
    }
  );
});
app.get("/api/profile", (req, res) => {

  if (!req.session.userId) {
    return res.status(401).json({ message: "Not logged in" });
  }

  const userId = req.session.userId;

  db.query(
    `SELECT u.name, s.sector, s.funding_required 
     FROM users u
     LEFT JOIN startups s ON u.id = s.founder_id
     WHERE u.id = ?`,
    [userId],
    (err, results) => {

      if (err) {
        return res.json({ success: false });
      }

      if (results.length === 0) {
        return res.json({ success: false });
      }

      res.json({
        success: true,
        profile: results
      });
    }
  );
});
app.post("/api/startup/update/:id", (req, res) => {
  if (!req.session.userId) return res.status(401).send("Unauthorized");

  const startupId = req.params.id;
  const updates = req.body;

  const sql = "UPDATE startups SET ? WHERE id = ? AND founder_id = ?";
  
  db.query(sql, [updates, startupId, req.session.userId], (err, result) => {
    if (err) {
      console.error(err);
      return res.json({ success: false, message: "Update failed" });
    }
    res.json({ success: true });
  });
});
// GET current logged-in user info
app.get("/api/me", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  db.query("SELECT id, name, email, role, niches, city FROM users WHERE id = ?", [req.session.userId], (err, results) => {
    if (err || !results.length) return res.status(500).json({ success: false });
    res.json({ success: true, user: results[0] });
  });
});
app.get('/investor-profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'investor_profile.html'));
});
app.post('/api/me/update', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ success: false });
  const { name, phone_number, city, company_name } = req.body;
  db.query('UPDATE users SET name=?, phone_number=?, city=?, company_name=? WHERE id=?',
    [name, phone_number, city, company_name, req.session.userId],
    (err) => {
      if (err) return res.status(500).json({ success: false });
      res.json({ success: true });
    });
});
// Logout
app.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});