// routes/student.routes.js
const express = require('express');
const router = express.Router();
// IMPORTANT: The path is ../config/db because this file is inside the 'routes' folder
const { query } = require('../config/db'); 

// --- GET STUDENT PROFILE ---
// Endpoint: /api/students/:cId/:sId
router.get('/:cId/:sId', async (req, res) => {
    const { cId, sId } = req.params;
    try {
        // We use the composite key (College_ID and Student_ID)
        const sql = 'SELECT * FROM Student WHERE College_ID = ? AND Student_ID = ?';
        const [student] = await query(sql, [cId, sId]);

        if (student.length === 0) {
            return res.status(404).json({ error: 'Student not found.' });
        }
        res.status(200).json(student[0]);
    } catch (error) {
        console.error('Error fetching student profile:', error);
        res.status(500).json({ error: 'Failed to retrieve student profile.' });
    }
});

// --- POST NEW APPLICATION ---
// Endpoint: /api/applications
router.post('/', async (req, res) => {
    // Get required data from the request body
    const { studentId, collegeId, internshipId, date } = req.body; 

    // Basic validation
    if (!studentId || !collegeId || !internshipId || !date) {
        return res.status(400).json({ error: 'Missing required fields (studentId, collegeId, internshipId, date).' });
    }

    try {
        // Check for existing application to prevent duplicates
        const checkSql = 'SELECT * FROM Application WHERE College_ID = ? AND Student_ID = ? AND Internship_ID = ?';
        const [existing] = await query(checkSql, [collegeId, studentId, internshipId]);

        if (existing.length > 0) {
            return res.status(409).json({ error: 'Application already exists for this internship.' });
        }

        // Insert new application. Initial Status is 'Pending'
        const insertSql = `
            INSERT INTO Application (College_ID, Student_ID, Internship_ID, Date, Status) 
            VALUES (?, ?, ?, ?, 'Pending')
        `;
        const [result] = await query(insertSql, [collegeId, studentId, internshipId, date]);

        res.status(201).json({ 
            message: 'Application submitted successfully!',
            applicationId: result.insertId 
        });
    } catch (error) {
        console.error('Error submitting application:', error);
        res.status(500).json({ error: 'Failed to submit application. Check if Student and Internship IDs are valid.' });
    }
});

// --- GET STUDENT'S APPLICATIONS ---
// Endpoint: /api/applications/:cId/:sId
router.get('/:cId/:sId', async (req, res) => {
    const { cId, sId } = req.params;

    try {
        // Join Application with Internship and Company to get full details
        const sql = `
            SELECT 
                A.Application_ID, 
                A.Date, 
                A.Status,
                I.Name AS Internship_Title, -- FIXED: Changed I.Title to I.Name
                C.Company_Name AS Company_Name, -- FIXED: Changed C.Name to C.Company_Name
                I.Location,
                I.Stipend
            FROM 
                Application A
            JOIN 
                Internship I ON A.Internship_ID = I.Internship_ID
            JOIN
                Company C ON I.Company_ID = C.Company_ID
            WHERE 
                A.College_ID = ? AND A.Student_ID = ?
            ORDER BY 
                A.Date DESC;
        `;
        const [applications] = await query(sql, [cId, sId]);

        res.status(200).json(applications);
    } catch (error) {
        console.error('Error fetching applications:', error);
        res.status(500).json({ error: 'Failed to retrieve applications.' });
    }
});


// --- UPDATE APPLICATION STATUS (e.g., Pending -> Accepted/Rejected) ---
// Endpoint: /api/applications/status
router.put('/status', async (req, res) => {
    const { applicationId, newStatus } = req.body;

    if (!applicationId || !newStatus) {
        return res.status(400).json({ error: 'Missing applicationId or newStatus.' });
    }

    // Optional: Validate newStatus against allowed values
    const allowedStatuses = ['Pending', 'Accepted', 'Rejected'];
    if (!allowedStatuses.includes(newStatus)) {
        return res.status(400).json({ error: 'Invalid status. Must be Pending, Accepted, or Rejected.' });
    }

    try {
        const sql = 'UPDATE Application SET Status = ? WHERE Application_ID = ?';
        const [result] = await query(sql, [newStatus, applicationId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Application ID not found.' });
        }

        res.status(200).json({ 
            message: 'Application status updated successfully.',
            updatedId: applicationId,
            newStatus: newStatus
        });
    } catch (error) {
        console.error('Error updating status:', error);
        res.status(500).json({ error: 'Failed to update application status.' });
    }
});


module.exports = router;