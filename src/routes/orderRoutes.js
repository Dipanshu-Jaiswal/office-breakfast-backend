
const express = require("express");
const router = express.Router();

const {
  createOrder,
  updateOrder,
  getMyOrder,
  getAllOrders,
} = require("../controllers/orderController");

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Daily breakfast order management APIs
 */

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Place a new breakfast order
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - employeeId
 *               - paymentMethod
 *               - items
 *             properties:
 *               employeeId:
 *                 type: integer
 *                 example: 1
 *               paymentMethod:
 *                 type: string
 *                 enum: [Cash, Online]
 *                 example: Cash
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - productId
 *                     - quantity
 *                   properties:
 *                     productId:
 *                       type: integer
 *                       example: 1
 *                     quantity:
 *                       type: integer
 *                       example: 2
 *     responses:
 *       201:
 *         description: Order placed successfully
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Employee not found
 *       409:
 *         description: Order already exists for today
 *       500:
 *         description: Internal server error
 */
router.post("/", createOrder);

/**
 * @swagger
 * /api/orders/my-order:
 *   get:
 *     summary: Get employee's order for today
 *     tags: [Orders]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Employee order fetched successfully
 *       400:
 *         description: Valid employee ID is required
 *       500:
 *         description: Unable to fetch order
 */
router.get("/my-order", getMyOrder);

/**
 * @swagger
 * /api/orders/{id}:
 *   put:
 *     summary: Update an existing daily order
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - employeeId
 *               - paymentMethod
 *               - items
 *             properties:
 *               employeeId:
 *                 type: integer
 *                 example: 1
 *               paymentMethod:
 *                 type: string
 *                 enum: [Cash, Online]
 *                 example: Online
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: integer
 *                       example: 1
 *                     quantity:
 *                       type: integer
 *                       example: 3
 *     responses:
 *       200:
 *         description: Order updated successfully
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Today's order not found
 *       500:
 *         description: Internal server error
 */
router.put("/:id", updateOrder);

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all employees' orders for today
 *     tags: [Orders]
 *     responses:
 *       200:
 *         description: Today's orders fetched successfully
 *       500:
 *         description: Unable to fetch today's orders
 */
router.get("/", getAllOrders);

module.exports = router;
