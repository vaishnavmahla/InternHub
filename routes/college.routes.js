// routes/college.routes.js
const express = require('express');
const router = express.Router();
const { query } = require('../config/db'); 

/**
 * @route   GET /api/college/stats/:collegeId
 * @desc    Get dashboard stats for a specific college
 * @access  Private
 */
router.get('/stats/:collegeId', async (req, res) => {
  try {
    const { collegeId } = req.params;

    const [
      studentsResult,
      applicationsResult,
      placementsResult
    ] = await Promise.all([
      query('SELECT COUNT(*) AS count FROM Student WHERE College_ID = ?', [collegeId]),
      query('SELECT COUNT(*) AS count FROM Application WHERE College_ID = ?', [collegeId]),
      query('SELECT COUNT(*) AS count FROM Application WHERE College_ID = ? AND Status = "Accepted"', [collegeId])
    ]);

    res.json({
      totalStudents: studentsResult[0].count,
      totalApplications: applicationsResult[0].count,
      placements: placementsResult[0].count
    });

  } catch (error) {
    console.error('Error fetching college stats:', error);
    res.status(500).json({ error: 'Failed to retrieve stats.' });
  }
});

/**
 * @route   GET /api/college/students/:collegeId
 * @desc    Get all students for a specific college
 * @access  Private
 */
router.get('/students/:collegeId', async (req, res) => {
  try {
    const { collegeId } = req.params;
    
    // Selects all students belonging to this college
    const sql = `SELECT * FROM Student WHERE College_ID = ?`;
    const students = await query(sql, [collegeId]);
    res.status(200).json(students);

  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to retrieve students.' });
  }
});

/**
 * @route   GET /api/college/applications/:collegeId
 * @desc    Get all applications from students at this college
 * @access  Private
 */
router.get('/applications/:collegeId', async (req, res) => {
  try {
    const { collegeId } = req.params;

    const sql = `
      SELECT 
        S.Name AS Student_Name,
        I.Name AS Internship_Title,
        C.Company_Name,
        A.Status,
        A.Applied_Date
      FROM Application A
      JOIN Student S ON A.College_ID = S.College_ID AND A.Student_ID = S.Student_ID
      JOIN Internship I ON A.Internship_ID = I.Internship_ID
      JOIN Company C ON I.Company_ID = C.Company_ID
      WHERE 
        A.College_ID = ?
      ORDER BY
        A.Applied_Date DESC;
    `;
    
    const applications = await query(sql, [collegeId]);
    res.status(200).json(applications);

  } catch (error) {
    console.error('Error fetching college applications:', error);
    res.status(500).json({ error: 'Failed to retrieve applications.' });
  }
});

/**
 * @route   POST /api/college/students
 * @desc    Add a new student to this college
 * @access  Private
 */
router.post('/students', async (req, res) => {
  try {
    const { collegeId, studentId, name, email, password, dept, year, cgpa } = req.body;

    const sql = `
      INSERT INTO Student 
      (College_ID, Student_ID, Name, Dept, Year, CGPA, email, password)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await query(sql, [collegeId, studentId, name, dept, year, cgpa, email, password]);
    res.status(201).json({ success: true, message: 'Student created successfully!' });

  } catch (error) {
    // Handle specific error for duplicate Student_ID/email
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'A student with this ID or Email already exists.' });
    }
    console.error('Error adding student:', error);
    res.status(500).json({ error: 'Failed to add student.' });
  }
});

/**
 * @route   PUT /api/college/students/:collegeId/:studentId
 * @desc    Update an existing student's details
 * @access  Private
 */
router.put('/students/:collegeId/:studentId', async (req, res) => {
    try {
        const { collegeId, studentId } = req.params;
        const { name, email, dept, year, cgpa } = req.body;

        const sql = `
            UPDATE Student SET
                Name = ?,
                Dept = ?,
                Year = ?,
                CGPA = ?,
                email = ?
            WHERE
                College_ID = ? AND Student_ID = ?
        `;
        
        const result = await query(sql, [name, dept, year, cgpa, email, collegeId, studentId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Student not found.' });
        }

        res.status(200).json({ success: true, message: 'Student updated successfully!' });

    } catch (error) {
        console.error('Error updating student:', error);
        res.status(500).json({ error: 'Failed to update student.' });
    }
});


module.exports = router;