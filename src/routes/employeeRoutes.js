const express = require("express");
const router = express.Router();

const {
  findOrCreateEmployee,
} = require("../controllers/employeeController");

/**
 * @swagger
 * tags:
 *   name: Employees
 *   description: Employee management APIs
 */

/**
 * @swagger
 * /api/employees:
 *   post:
 *     summary: Find existing employee or create a new employee
 *     tags: [Employees]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Dipanshu Jaiswal
 *     responses:
 *       200:
 *         description: Employee found or created successfully
 *       400:
 *         description: Employee name is required
 *       500:
 *         description: Internal server error
 */
router.post("/", findOrCreateEmployee);

module.exports = router;