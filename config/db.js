// config/db.js
const mysql = require('mysql2/promise');
// Load environment variables from .env (handled in index.js for application setup, but included here for module testing consistency)
require('dotenv').config();

// Configuration using environment variables from your .env file
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, // This comes from your .env file
    database: process.env.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create the connection pool (efficiently manages multiple database connections)
const pool = mysql.createPool(dbConfig);

/**
 * Executes a prepared SQL query safely.
 * @param {string} sql - The SQL query string.
 * @param {Array} [params=[]] - An array of parameters for the prepared statement.
 * @returns {Promise<Array>} The results of the query.
 */
async function query(sql, params = []) {
    let connection;
    try {
        connection = await pool.getConnection(); // Get a connection from the pool
        const [results] = await connection.execute(sql, params); // Execute the query
        return results;
    } catch (error) {
        console.error("Database Query Error:", error.message);
        throw error; // Re-throw the error for Express routes to handle
    } finally {
        if (connection) connection.release(); // IMPORTANT: Release the connection back to the pool
    }
}

// Function to test the connection pool on startup
async function testConnection() {
    try {
        await pool.getConnection();
        console.log("Database pool initialized successfully.");
    } catch (error) {
        console.error("Database Initialization FAILED! Check DB credentials in .env and MySQL status:", error.message);
    }
}

// Export the query function for use in routes and the connection test
module.exports = {
    query,
    testConnection
};