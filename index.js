// index.js (Main Application File)
const express = require('express');
const cors = require('cors');
// Import the built-in 'path' module for reliable file path handling
const path = require('path'); 
// Load environment variables from the .env file
require('dotenv').config();

// The database config file is correctly located in config/db.js
// Assuming your database file is named 'config/db.js' and exports testConnection and query
const { testConnection, query } = require('./config/db');

// Import the route files
// IMPORTANT: Make sure these files exist in a 'routes' folder relative to index.js
const studentRoutes = require('./routes/student.routes');
const publicRoutes = require('./routes/public.routes'); 
const companyRoutes = require('./routes/company.routes');
const collegeRoutes = require('./routes/college.routes'); 

const app = express();
// Use the PORT from the .env file, or default to 3000
const port = process.env.PORT || 3000; 

// --- Middleware Setup ---
app.use(cors()); // Crucial for allowing your frontend to make requests
app.use(express.json()); // Allows the server to accept JSON in POST requests

// Serve static files (HTML, CSS, client-side JS) from the root directory
// This allows the browser to access files like homepage2.html, login.html, etc.
// The path.join(__dirname, '') resolves to the directory where index.js is located.
app.use(express.static(path.join(__dirname, '')));

// Test the database connection pool upon application startup
testConnection();

// --- BASIC TEST ROUTE & HOMEPAGE REDIRECT ---
app.get('/', (req, res) => {
    // Redirect any request to the server root (http://localhost:3000) 
    // directly to your designated homepage file.
    res.redirect('/homepage2.html');
});

// --- LOGIN ROUTE (UPDATED FOR ID/EMAIL LOGIN) ---
app.post('/api/login', async (req, res) => {
    const { role, email, password } = req.body; 
    const allowedRoles = {
        student: 'Student',
        company: 'Company',
        college: 'College'
    };

    if (!allowedRoles[role]) {
        return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }

    const tableName = allowedRoles[role];
    let identifierColumn = role === 'student' ? 'Student_ID' : role === 'company' ? 'Company_ID' : 'College_ID';
    
    // Check if the input is an email (contains '@') or an ID
    const isEmail = email.includes('@');
    // If it's an email, look up by 'Email' column, otherwise use the role-specific ID column
    const lookupColumn = isEmail ? 'Email' : identifierColumn;
    
    // NOTE: Passwords should be HASHED in a real-world application!
    // We are using a simple string match here for demonstration
    const sql = `SELECT * FROM ${tableName} WHERE ${lookupColumn} = ? AND Password = ?`;
    
    try {
        const users = await query(sql, [email, password]);

        if (users.length > 0) {
            const user = users[0];
            let userData = { role: role };

            // Structure user data based on role for localStorage
            if (role === 'student') {
                userData = { 
                    role: 'student',
                    College_ID: user.College_ID, 
                    Student_ID: user.Student_ID,
                    Name: user.Name 
                };
            } else if (role === 'company') {
                userData = { 
                    role: 'company',
                    Company_ID: user.Company_ID, 
                    Name: user.Company_Name 
                };
            } else if (role === 'college') {
                userData = { 
                    role: 'college',
                    College_ID: user.College_ID, 
                    Name: user.College_Name // Assumes College table has College_Name
                };
            }

            res.json({ success: true, user: userData });

        } else {
            // No user found with those credentials
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    } catch (err) {
        // This log is crucial for debugging database issues
        console.error('Login error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// --- ROUTE REGISTRATIONS ---

// 1. PUBLIC READ ROUTES (Companies and Internships for non-logged-in users/homepage)
app.use('/api', publicRoutes);

// 2. APPLICATION AND STUDENT ROUTES
// These typically handle student dashboard functionality like applying or checking applications
app.use('/api/applications', studentRoutes);
app.use('/api/students', studentRoutes); // Also contains the password update route

// 3. COMPANY ROUTES
app.use('/api/company', companyRoutes);

// 4. COLLEGE ROUTES
app.use('/api/college', collegeRoutes);


// Start the Express server and listen for connections
app.listen(port, () => {
    console.log(`***************************************************`);
    console.log(`    🚀 Server listening on port ${port}`);
    console.log(`    🌐 Frontend Homepage: http://localhost:${port}/homepage2.html`); 
    console.log(`    (Backend Root: http://localhost:${port})`);
    console.log(`***************************************************`);
    console.log('Press CTRL+C to stop the server.');
});