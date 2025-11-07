// routes/internship.routes.js
const express = require('express');
const router = express.Router();
const db = require('../db.config');

// --- GET ALL INTERNSHIPS (Read) ---
router.get('/', async (req, res) => {
    try {
        const [internships] = await db.query('SELECT * FROM Internship');
        res.status(200).json(internships);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch internships.' });
    }
});

// --- POST A NEW INTERNSHIP (Create) ---
router.post('/', async (req, res) => {
    const { Company_ID, Title, Description, Slots_Available } = req.body;
    try {
        // IMPORTANT: Use prepared statements (?) to prevent SQL Injection
        const sql = 'INSERT INTO Internship (Company_ID, Title, Description, Slots_Available) VALUES (?, ?, ?, ?)';
        const [result] = await db.query(sql, [Company_ID, Title, Description, Slots_Available]);

        res.status(201).json({ 
            message: 'Internship created successfully!',
            id: result.insertId
        });
    } catch (error) {
        res.status(400).json({ error: 'Failed to create internship.' });
    }
});

module.exports = router;