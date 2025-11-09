// routes/student.routes.js
const express = require('express');
const router = express.Router();
const { query } = require('../config/db'); 

/**
 * @route   GET /api/applications/:collegeId/:studentId
 * @desc    Get all applications for a SPECIFIC student
 * @access  Private
 */
router.get('/:collegeId/:studentId', async (req, res) => {
  try {
    const { collegeId, studentId } = req.params;

    const sql = `
      SELECT 
        A.Application_ID, A.Status, A.Applied_Date,
        I.Name AS Internship_Title,
        C.Company_Name
      FROM Application A
      JOIN Internship I ON A.Internship_ID = I.Internship_ID
      JOIN Company C ON I.Company_ID = C.Company_ID
      WHERE 
        A.College_ID = ? AND A.Student_ID = ?
      ORDER BY
        A.Applied_Date DESC;
    `;

    const applications = await query(sql, [collegeId, studentId]);
    res.status(200).json(applications);

  } catch (error) {
    console.error('Error fetching student applications:', error);
    res.status(500).json({ error: 'Failed to retrieve applications.' });
  }
});

/**
 * @route   POST /api/applications/apply
 * @desc    Submit a new application
 * @access  Private
 */
router.post('/apply', async (req, res) => {
  try {
    const { collegeId, studentId, internshipId } = req.body;

    // 1. Check if already applied
    const checkSql = "SELECT * FROM Application WHERE College_ID = ? AND Student_ID = ? AND Internship_ID = ?";
    const existing = await query(checkSql, [collegeId, studentId, internshipId]);

    if (existing.length > 0) {
      return res.status(400).json({ error: 'You have already applied for this internship.' });
    }

    // 2. Insert new application
    const insertSql = `
      INSERT INTO Application (College_ID, Student_ID, Internship_ID, Status) 
      VALUES (?, ?, ?, 'Pending')
    `;
    await query(insertSql, [collegeId, studentId, internshipId]);
    
    // The trigger in your database will automatically decrement the slots
    res.status(201).json({ success: true, message: 'Application submitted successfully!' });

  } catch (error) {
    console.error('Error submitting application:', error);
    res.status(500).json({ error: 'Failed to submit application.' });
  }
});


/**
 * @route   PUT /api/students/password
 * @desc    Update a student's password
 * @access  Private
 */
router.put('/password', async (req, res) => {
    try {
        const { collegeId, studentId, newPassword } = req.body;

        // Note: In a real app, you would HASH this password with bcrypt
        const sql = `
            UPDATE Student 
            SET password = ? 
            WHERE College_ID = ? AND Student_ID = ?
        `;
        
        const result = await query(sql, [newPassword, collegeId, studentId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Student not found.' });
        }

        res.status(200).json({ success: true, message: 'Password updated successfully!' });

    } catch (error) {
        console.error('Error updating password:', error);
        res.status(500).json({ error: 'Failed to update password.' });
    }
});

// routes/student.routes.js

/**
 * @route   GET /api/students/profile/:collegeId/:studentId
 * @desc    Get a specific student's profile details (excluding password)
 * @access  Private
 */
router.get('/profile/:collegeId/:studentId', async (req, res) => {
  try {
    const { collegeId, studentId } = req.params;

    // Selects all details EXCEPT the password
    const sql = `
      SELECT Name, Student_ID, Dept, Year, CGPA, email, Resume_Link 
      FROM Student 
      WHERE College_ID = ? AND Student_ID = ?
    `;
    
    // Using [student] destructuring to get the first (and only) result
    const [student] = await query(sql, [collegeId, studentId]);

    if (!student) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }

    res.status(200).json(student);

  } catch (error) {
    console.error('Error fetching student profile:', error);
    res.status(500).json({ error: 'Failed to retrieve profile.' });
  }
});

// routes/student.routes.js

/**
 * @route   PUT /api/students/resume
 * @desc    Update a student's resume link
 * @access  Private
 */
router.put('/resume', async (req, res) => {
  try {
    const { collegeId, studentId, resumeLink } = req.body;

    const sql = `
      UPDATE Student 
      SET Resume_Link = ? 
      WHERE College_ID = ? AND Student_ID = ?
    `;
    
    const result = await query(sql, [resumeLink, collegeId, studentId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.status(200).json({ success: true, message: 'Resume updated successfully!' });

  } catch (error) {
    console.error('Error updating resume link:', error);
    res.status(500).json({ error: 'Failed to update resume.' });
  }
});

module.exports = router;