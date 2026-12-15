const pool = require("../config/db");

// FIND EXISTING EMPLOYEE OR CREATE NEW EMPLOYEE
const findOrCreateEmployee = async (req, res) => {
  try {
    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Employee name is required",
      });
    }

    const employeeName = name.trim().replace(/\s+/g, " ");
    const normalizedName = employeeName.toLowerCase();

    const result = await pool.query(
      `INSERT INTO employees (name, normalized_name)
       VALUES ($1, $2)
       ON CONFLICT (normalized_name)
       DO UPDATE SET normalized_name = EXCLUDED.normalized_name
       RETURNING id, name`,
      [employeeName, normalizedName]
    );

    return res.status(200).json({
      success: true,
      message: "Employee found successfully",
      employee: result.rows[0],
    });
  } catch (error) {
    console.error("Find or create employee error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  findOrCreateEmployee,
};
