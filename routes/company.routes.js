// routes/company.routes.js
const express = require('express');
const router = express.Router();
const { query } = require('../config/db'); 

/**
 * @route   GET /api/company/stats/:companyId
 * @desc    Get all dashboard stats for a specific company
 * @access  Private
 */
router.get('/stats/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const [
      internshipsResult,
      applicantsResult,
      hiredResult,
      pendingResult
    ] = await Promise.all([
      query('SELECT COUNT(*) AS count FROM Internship WHERE Company_ID = ?', [companyId]),
      query(`SELECT COUNT(*) AS count FROM Application a JOIN Internship i ON a.Internship_ID = i.Internship_ID WHERE i.Company_ID = ?`, [companyId]),
      query(`SELECT COUNT(*) AS count FROM Application a JOIN Internship i ON a.Internship_ID = i.Internship_ID WHERE i.Company_ID = ? AND a.Status = 'Accepted'`, [companyId]),
      query(`SELECT COUNT(*) AS count FROM Application a JOIN Internship i ON a.Internship_ID = i.Internship_ID WHERE i.Company_ID = ? AND a.Status = 'Pending'`, [companyId])
    ]);
    res.json({
      activeInternships: internshipsResult[0].count,
      totalApplicants: applicantsResult[0].count,
      internsHired: hiredResult[0].count,
      pendingReviews: pendingResult[0].count
    });
  } catch (error) {
    console.error('Error fetching company stats:', error);
    res.status(500).json({ error: 'Failed to retrieve stats.' });
  }
});

// routes/company.routes.js

/**
 * @route   GET /api/company/applications/:companyId
 * @desc    Get all applications for a company's internships
 * @access  Private
 */
router.get('/applications/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;

    const sql = `
      SELECT 
        S.Name AS Student_Name,
        S.CGPA,
        I.Name AS Internship_Title,
        A.Status,
        A.Applied_Date,
        A.Application_ID
      FROM Application A
      JOIN Internship I ON A.Internship_ID = I.Internship_ID
      JOIN Student S ON A.College_ID = S.College_ID AND A.Student_ID = S.Student_ID
      WHERE I.Company_ID = ?
      ORDER BY
        I.Name ASC,
        S.CGPA DESC;
    `;
    
    const applications = await query(sql, [companyId]);
    res.status(200).json(applications);

  } catch (error) {
    console.error('Error fetching received applications:', error);
    res.status(500).json({ error: 'Failed to retrieve applications.' });
  }
});

/**
 * @route   POST /api/company/internships
 * @desc    Add a new internship
 * @access  Private
 */
router.post('/internships', async (req, res) => {
  try {
    const { companyId, title, location, stipend, duration, description, role, mode, slots, deadline } = req.body;
    
    // Generate a new unique Internship_ID (simple version)
    const newInternshipId = 'I' + Date.now().toString().slice(-6);

    const sql = `
      INSERT INTO Internship 
      (Internship_ID, Company_ID, Name, Stipend, Role, Dead_Line, Location, Mode, Slots_Available, Duration, Description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await query(sql, [
      newInternshipId, companyId, title, stipend, role, deadline, location, mode, slots, duration, description
    ]);
    
    res.status(201).json({ success: true, message: 'Internship created successfully!' });

  } catch (error) {
    console.error('Error adding internship:', error);
    res.status(500).json({ error: 'Failed to add internship.' });
  }
});

// routes/company.routes.js

/**
 * @route   GET /api/company/internships/:companyId
 * @desc    Get all internships for a specific company (for 'Manage' table)
 * @access  Private
 */
router.get('/internships/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;

    // This SQL query joins Internship with Application to count applicants
    // It uses LEFT JOIN to ensure internships with 0 applicants are still shown
    const sql = `
      SELECT 
        I.Internship_ID,
        I.Name AS Title,
        I.Location,
        I.Stipend,
        I.Duration,
        I.Role,
        I.Mode,
        I.Slots_Available,
        I.Dead_Line,
        I.Description,
        COUNT(A.Application_ID) AS Applicants
      FROM Internship I
      LEFT JOIN Application A ON I.Internship_ID = A.Internship_ID
      WHERE I.Company_ID = ?
      GROUP BY I.Internship_ID
      ORDER BY I.Dead_Line DESC
    `;
    
    const internships = await query(sql, [companyId]);
    res.status(200).json(internships);

  } catch (error) {
    console.error('Error fetching company internships:', error);
    res.status(500).json({ error: 'Failed to retrieve internships.' });
  }
});

// (Keep the rest of your routes, like PUT /internships/:internshipId)



/**
 * @route   PUT /api/company/internships/:internshipId
 * @desc    Update an existing internship
 * @access  Private
 */
router.put('/internships/:internshipId', async (req, res) => {
  try {
    const { internshipId } = req.params;
    const { companyId, title, location, stipend, duration, description, role, mode, slots, deadline } = req.body;

    const sql = `
      UPDATE Internship SET
        Name = ?, Stipend = ?, Role = ?, Dead_Line = ?, Location = ?,
        Mode = ?, Slots_Available = ?, Duration = ?, Description = ?
      WHERE
        Internship_ID = ? AND Company_ID = ? 
    `;
    
    const result = await query(sql, [
      title, stipend, role, deadline, location, mode, slots, duration, description,
      internshipId, companyId
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Internship not found or you do not have permission to edit.' });
    }
    
    res.status(200).json({ success: true, message: 'Internship updated successfully!' });

  } catch (error) {
    console.error('Error updating internship:', error);
    res.status(500).json({ error: 'Failed to update internship.' });
  }
});

// --- ADD THIS NEW ROUTE ---

/**
 * @route   DELETE /api/company/internships/:internshipId
 * @desc    Delete an existing internship and its applications
 * @access  Private
 */
router.delete('/internships/:internshipId', async (req, res) => {
  try {
    const { internshipId } = req.params;
    const { companyId } = req.body; // Get companyId from the body for verification

    // 1. Verify this company actually owns the internship
    const [internship] = await query('SELECT Company_ID FROM Internship WHERE Internship_ID = ?', [internshipId]);

    if (!internship || internship.Company_ID !== companyId) {
      return res.status(403).json({ error: 'Permission denied. You do not own this internship.' });
    }

    // 2. Delete all applications associated with this internship (to avoid foreign key errors)
    await query('DELETE FROM Application WHERE Internship_ID = ?', [internshipId]);

    // 3. Now, safely delete the internship itself
    await query('DELETE FROM Internship WHERE Internship_ID = ?', [internshipId]);

    res.status(200).json({ success: true, message: 'Internship and all associated applications removed.' });

  } catch (error) {
    console.error('Error deleting internship:', error);
    res.status(500).json({ error: 'Failed to delete internship.' });
  }
});

/**
 * @route   PUT /api/company/applications/:applicationId
 * @desc    Accept or Reject a student's application
 * @access  Private
 */
router.put('/applications/:applicationId', async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { newStatus, companyId } = req.body; // 'Accepted' or 'Rejected'

    // Security Check:
    const sql = `
      UPDATE Application A
      JOIN Internship I ON A.Internship_ID = I.Internship_ID
      SET 
        A.Status = ?
      WHERE 
        A.Application_ID = ? AND I.Company_ID = ?
    `;

    const result = await query(sql, [newStatus, applicationId, companyId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Application not found or permission denied.' });
    }

    res.status(200).json({ success: true, message: `Application ${newStatus}` });

  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ error: 'Failed to update status.' });
  }
});


module.exports = router;