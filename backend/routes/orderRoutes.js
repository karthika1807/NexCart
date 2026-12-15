
const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/Product");

const { authenticateToken, adminOnly } = require("../middleware/authMiddleware");

// POST - Place order (LOGIN REQUIRED)
router.post("/", authenticateToken, async (req, res) => {
  const updatedProducts = [];

  try {
    const { customer, products, totalAmount } = req.body;

    if (
      !customer ||
      !customer.name ||
      !customer.phone ||
      !customer.email ||
      !customer.address ||
      !customer.city ||
      !customer.pincode ||
      !Array.isArray(products) ||
      products.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide valid customer and order details.",
      });
    }

    for (const item of products) {
      if (
        !item.productId ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity.",
        });
      }
    }

    for (const item of products) {
      const product = await Product.findOneAndUpdate(
        {
          _id: item.productId,
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity },
        },
        { new: true }
      );

      if (!product) {
        throw new Error(
          `Insufficient stock or product unavailable: ${item.name}`
        );
      }

      updatedProducts.push({
        productId: item.productId,
        quantity: item.quantity,
      });
    }

    const orderId = "NC-" + Date.now();

    const newOrder = new Order({
      orderId,
      customer,
      products,
      totalAmount,
      status: "Pending",
    });

    await newOrder.save();

    res.status(201).json({
      message: "Order placed successfully!",
      order: newOrder,
    });
  } catch (error) {
    console.error("Order creation error:", error.message);

    for (const item of updatedProducts) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }

    res.status(400).json({
      message: error.message || "Failed to place order.",
    });
  }
});

// GET - View all orders (ADMIN ONLY)
router.get("/", authenticateToken, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch orders.",
    });
  }
});

// GET - Track order
router.get("/:orderId", async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({
      message: "Failed to track order.",
    });
  }
});

// PATCH - Update order status (ADMIN ONLY)
router.patch(
  "/:orderId/status",
  authenticateToken,
  adminOnly,
  async (req, res) => {
    try {
      const allowedStatuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ];

      const { status } = req.body;

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid order status.",
        });
      }

      const order = await Order.findOneAndUpdate(
        { orderId: req.params.orderId },
        { status },
        { new: true, runValidators: true }
      );

      if (!order) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      res.json({
        message: "Order status updated successfully!",
        order,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to update order status.",
      });
    }
  }
);

module.exports = router;
