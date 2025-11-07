// routes/public.routes.js
const express = require('express');
const router = express.Router();
// IMPORTANT: The path is ../config/db because this file is inside the 'routes' folder
const { query } = require('../config/db'); 

// --- GET ALL COMPANIES ---
router.get('/companies', async (req, res) => {
    try {
        const sql = 'SELECT * FROM Company';
        const [companies] = await query(sql);
        res.status(200).json(companies);
    } catch (error) {
        console.error('Error fetching companies:', error);
        res.status(500).json({ error: 'Failed to retrieve company list.' });
    }
});

// --- GET ALL INTERNSHIPS (Joining with Company Name) ---
router.get('/internships', async (req, res) => {
    try {
        const sql = `
            SELECT 
                I.Internship_ID, 
                I.Company_ID,
                C.Company_Name AS Company_Name,  -- CORRECTED: Uses C.Company_Name (from schema)
                I.Name AS Title,  -- CORRECTED: Uses I.Name (from schema) and aliases it as Title
                I.Description, 
                I.Slots_Available,
                I.Location,
                I.Stipend,
                I.Duration
            FROM 
                Internship I
            JOIN 
                Company C ON I.Company_ID = C.Company_ID
            ORDER BY
                I.Internship_ID;
        `;
        const [internships] = await query(sql);
        res.status(200).json(internships);
    } catch (error) {
        console.error('Error fetching internships:', error);
        res.status(500).json({ error: 'Failed to retrieve internship list.' });
    }
});

module.exports = router;