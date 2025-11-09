// routes/public.routes.js
const express = require('express');
const router = express.Router();
const { query } = require('../config/db'); 

/**
 * @route   GET /api/companies
 * @desc    Get all companies
 * @access  Public
 */
router.get('/companies', async (req, res) => {
    try {
        const sql = 'SELECT * FROM Company';
        const companies = await query(sql); 
        res.status(200).json(companies);

    } catch (error) {
        console.error('Error fetching companies:', error);
        res.status(500).json({ error: 'Failed to retrieve company list.' });
    }
});

/**
 * @route   GET /api/internships
 * @desc    Get all internships, joined with company details
 * @access  Public
 */
router.get('/internships', async (req, res) => {
    try {
        const sql = `
            SELECT 
                I.Internship_ID, 
                I.Company_ID,
                C.Company_Name,
                I.Name AS Title,
                I.Stipend,
                I.Role,
                I.Dead_Line,
                I.Location,
                I.Mode,
                I.Slots_Available,
                I.Duration,
                I.Description
            FROM 
                Internship I
            JOIN 
                Company C ON I.Company_ID = C.Company_ID
            ORDER BY
                I.Internship_ID;
        `;
        
        const internships = await query(sql);
        res.status(200).json(internships); 

    } catch (error) {
        console.error('Error fetching internships:', error);
        res.status(500).json({ error: 'Failed to retrieve internship list.' });
    }
});

module.exports = router;