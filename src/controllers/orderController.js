
const pool = require("../config/db");

// GET TODAY'S DATE IN IST
const getTodayIST = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

// CREATE ORDER
const createOrder = async (req, res) => {
  const client = await pool.connect();

  try {
    const { employeeId, paymentMethod, items } = req.body;

    if (!employeeId || !Number.isInteger(Number(employeeId)) || Number(employeeId) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid employee ID is required",
      });
    }

    if (!["Cash", "Online"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Payment method must be Cash or Online",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one product is required",
      });
    }

    const today = getTodayIST();

    await client.query("BEGIN");

    const employee = await client.query(
      "SELECT id FROM employees WHERE id = $1",
      [employeeId]
    );

    if (employee.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const orderResult = await client.query(
      `INSERT INTO orders (employee_id, order_date, payment_method)
       VALUES ($1, $2, $3)
       ON CONFLICT (employee_id, order_date) DO NOTHING
       RETURNING id`,
      [employeeId, today, paymentMethod]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "You have already placed an order today. Please edit your existing order.",
      });
    }

    const orderId = orderResult.rows[0].id;
    let totalAmount = 0;

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        throw new Error("Invalid product ID or quantity");
      }

      const productResult = await client.query(
        "SELECT id, name, price FROM products WHERE id = $1",
        [productId]
      );

      if (productResult.rows.length === 0) {
        throw new Error(`Product ${productId} not found`);
      }

      const product = productResult.rows[0];
      const lineTotal = Number(product.price) * quantity;

      totalAmount += lineTotal;

      await client.query(
        `INSERT INTO order_items
         (order_id, product_id, product_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, product.id, product.name, product.price, quantity]
      );
    }

    await client.query(
      "UPDATE orders SET total_amount = $1 WHERE id = $2",
      [totalAmount, orderId]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      orderId,
      totalAmount,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create order error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to create order",
    });
  } finally {
    client.release();
  }
};

// GET MY ORDER FOR TODAY
const getMyOrder = async (req, res) => {
  try {
    const { employeeId } = req.query;

    if (!employeeId || !Number.isInteger(Number(employeeId)) || Number(employeeId) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid employee ID is required",
      });
    }

    const today = getTodayIST();

    const result = await pool.query(
      `SELECT
         o.id AS order_id,
         o.employee_id,
         o.payment_method,
         o.total_amount,
         o.order_date,
         oi.product_id,
         oi.product_name,
         oi.unit_price,
         oi.quantity,
         oi.line_total
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.employee_id = $1 AND o.order_date = $2
       ORDER BY oi.id`,
      [employeeId, today]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        success: true,
        order: null,
      });
    }

    const firstRow = result.rows[0];

    return res.status(200).json({
      success: true,
      order: {
        id: firstRow.order_id,
        employeeId: firstRow.employee_id,
        paymentMethod: firstRow.payment_method,
        totalAmount: firstRow.total_amount,
        orderDate: firstRow.order_date,
        items: result.rows
          .filter((row) => row.product_id !== null)
          .map((row) => ({
            productId: row.product_id,
            productName: row.product_name,
            price: row.unit_price,
            quantity: row.quantity,
            lineTotal: row.line_total,
          })),
      },
    });
  } catch (error) {
    console.error("Get my order error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order",
    });
  }
};

// UPDATE EXISTING ORDER
const updateOrder = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const { employeeId, paymentMethod, items } = req.body;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    if (!employeeId || !Number.isInteger(Number(employeeId)) || Number(employeeId) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid employee ID is required",
      });
    }

    if (!["Cash", "Online"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Payment method must be Cash or Online",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one product is required",
      });
    }

    await client.query("BEGIN");

    const today = getTodayIST();

    const orderResult = await client.query(
      `SELECT id FROM orders
       WHERE id = $1 AND employee_id = $2 AND order_date = $3
       FOR UPDATE`,
      [id, employeeId, today]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Today's order not found",
      });
    }

    await client.query(
      "DELETE FROM order_items WHERE order_id = $1",
      [id]
    );

    let totalAmount = 0;

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        throw new Error("Invalid product ID or quantity");
      }

      const productResult = await client.query(
        "SELECT id, name, price FROM products WHERE id = $1",
        [productId]
      );

      if (productResult.rows.length === 0) {
        throw new Error(`Product ${productId} not found`);
      }

      const product = productResult.rows[0];
      const lineTotal = Number(product.price) * quantity;

      totalAmount += lineTotal;

      await client.query(
        `INSERT INTO order_items
         (order_id, product_id, product_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, product.id, product.name, product.price, quantity]
      );
    }

    await client.query(
      `UPDATE orders
       SET payment_method = $1,
           total_amount = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [paymentMethod, totalAmount, id]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      orderId: Number(id),
      totalAmount,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update order error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to update order",
    });
  } finally {
    client.release();
  }
};

// GET ALL EMPLOYEES' ORDERS FOR TODAY
const getAllOrders = async (req, res) => {
  try {
    const today = getTodayIST();

    const result = await pool.query(
      `SELECT
         e.name AS employee_name,
         o.id AS order_id,
         o.payment_method,
         oi.product_name,
         oi.quantity
       FROM orders o
       JOIN employees e ON e.id = o.employee_id
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.order_date = $1
       ORDER BY e.name, o.id, oi.id`,
      [today]
    );

    const ordersMap = new Map();

    for (const row of result.rows) {
      if (!ordersMap.has(row.order_id)) {
        ordersMap.set(row.order_id, {
          employeeName: row.employee_name,
          paymentMethod: row.payment_method,
          items: [],
        });
      }

      ordersMap.get(row.order_id).items.push({
        productName: row.product_name,
        quantity: row.quantity,
      });
    }

    return res.status(200).json({
      success: true,
      date: today,
      count: ordersMap.size,
      orders: Array.from(ordersMap.values()),
    });
  } catch (error) {
    console.error("Get all orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch today's orders",
    });
  }
};

module.exports = {
  createOrder,
  updateOrder,
  getMyOrder,
  getAllOrders,
};
