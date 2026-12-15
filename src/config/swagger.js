
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");
const path = require("path");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Office Breakfast Club API",
      version: "1.0.0",
      description: "API documentation for Office Breakfast Club",
    },
    servers: [
      {
        url: "http://localhost:5000",
        description: "Local development server",
      },
    ],
    components: {
      schemas: {
        Employee: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Dipanshu Jaiswal" },
          },
        },
        Product: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Poha" },
            price: { type: "number", example: 15 },
          },
        },
        OrderItemInput: {
          type: "object",
          required: ["productId", "quantity"],
          properties: {
            productId: { type: "integer", example: 1 },
            quantity: { type: "integer", example: 2 },
          },
        },
        OrderInput: {
          type: "object",
          required: ["employeeId", "paymentMethod", "items"],
          properties: {
            employeeId: { type: "integer", example: 1 },
            paymentMethod: {
              type: "string",
              enum: ["Cash", "Online"],
              example: "Cash",
            },
            items: {
              type: "array",
              items: {
                $ref: "#/components/schemas/OrderItemInput",
              },
            },
          },
        },
      },
    },
  },

  apis: [path.join(__dirname, "../routes/*.js")],
};

const swaggerSpec = swaggerJsdoc(options);

// Debug Swagger paths
console.log(
  "Swagger paths:",
  Object.keys(swaggerSpec.paths || {})
);

module.exports = {
  swaggerUi,
  swaggerSpec,
};
