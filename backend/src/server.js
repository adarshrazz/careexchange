const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const hospitalRoutes = require("./routes/hospitalRoutes");
const resourceRoutes = require("./routes/resourceRoutes");
const requestRoutes = require("./routes/requestRoutes");
const allocationRoutes = require("./routes/allocationRoutes");
const custodyRoutes = require("./routes/custodyRoutes");
const auditRoutes = require("./routes/auditRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "CareExchange Backend is running"
    });
});

// Database connection test
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            success: true,
            message: "PostgreSQL connected successfully",
            databaseTime: result.rows[0].now
        });
    } catch (error) {
        console.error("Database test error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Authentication routes
app.use("/api/auth", authRoutes);
//Hospital management routes
app.use("/api/hospitals", hospitalRoutes);
// Resource management routes
app.use("/api/resources", resourceRoutes);
//Request management routes
app.use("/api/requests", requestRoutes);
app.use("/api/allocations", allocationRoutes);
app.use("/api/custody", custodyRoutes);
app.use("/api/audit", auditRoutes);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`CareExchange server running on port ${PORT}`);
});
