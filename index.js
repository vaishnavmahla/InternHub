// index.js (Main Application File)
const express = require('express');
const cors = require('cors');
// Load environment variables from the .env file
require('dotenv').config();

// The database config file is correctly located in config/db.js
const { testConnection, query } = require('./config/db');

// Import the route files
const studentRoutes = require('./routes/student.routes');
const publicRoutes = require('./routes/public.routes'); 

const app = express();
// Use the PORT from the .env file, or default to 3000
const port = process.env.PORT || 3000; 

// --- Middleware Setup ---
app.use(cors()); // Crucial for allowing your frontend to make requests
app.use(express.json()); // Allows the server to accept JSON in POST requests

// Test the database connection pool upon application startup
testConnection();

// --- BASIC TEST ROUTE ---
app.get('/', (req, res) => {
    res.send('Internship Platform Backend is running!');
});

// --- ROUTE REGISTRATION ---

// 1. PUBLIC READ ROUTES (Companies and Internships)
// Maps the routes in public.routes.js (/companies, /internships) to the prefix /api
app.use('/api', publicRoutes);


// 2. APPLICATION AND STUDENT ROUTES (CRUD operations)
// These routes handle student profiles and application submissions/updates.
app.use('/api/students', studentRoutes);
app.use('/api/applications', studentRoutes);


// Start the Express server and listen for connections
app.listen(port, () => {
    console.log(`***************************************************`);
    console.log(`    🚀 Server listening on port ${port}`);
    console.log(`    🔗 Test Companies API: http://localhost:${port}/api/companies`);
    console.log(`***************************************************`);
});