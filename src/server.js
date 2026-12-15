
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cron = require("node-cron");

const employeeRoutes = require("./routes/employeeRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");

const pool = require("./config/db");
const { swaggerUi, swaggerSpec } = require("./config/swagger");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Swagger Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

// Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Office Breakfast Club API is running!",
  });
});

// API Routes
app.use("/api/employees", employeeRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

// Not Found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// Global Error Handler
app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// DAILY ORDER CLEANUP AT MIDNIGHT IST
cron.schedule(
  "0 0 * * *",
  async () => {
    try {
      const result = await pool.query("DELETE FROM orders");

      console.log(
        `Daily orders cleaned up successfully. Deleted: ${result.rowCount}`
      );
    } catch (error) {
      console.error("Daily cleanup error:", error.message);
    }
  },
  {
    timezone: "Asia/Kolkata",
  }
);

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
