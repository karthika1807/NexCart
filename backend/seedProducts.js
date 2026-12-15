
const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");

const sampleProducts = [
  {
    name: "Wireless Headphones",
    description: "Premium wireless headphones with clear sound and comfortable design.",
    price: 2499,
    category: "Electronics",
    image: "https://placehold.co/400x300?text=Headphones",
    stock: 20,
  },
  {
    name: "Smart Watch",
    description: "Smart watch with fitness tracking and notification support.",
    price: 1999,
    category: "Electronics",
    image: "https://placehold.co/400x300?text=Smart+Watch",
    stock: 15,
  },
  {
    name: "Laptop Backpack",
    description: "Stylish and durable backpack with a dedicated laptop compartment.",
    price: 1299,
    category: "Accessories",
    image: "https://placehold.co/400x300?text=Backpack",
    stock: 25,
  },
  {
    name: "Running Shoes",
    description: "Lightweight running shoes designed for comfort and daily use.",
    price: 2999,
    category: "Fashion",
    image: "https://placehold.co/400x300?text=Running+Shoes",
    stock: 18,
  },
  {
    name: "Bluetooth Speaker",
    description: "Portable Bluetooth speaker with powerful sound and compact design.",
    price: 1499,
    category: "Electronics",
    image: "https://placehold.co/400x300?text=Speaker",
    stock: 12,
  },
  {
    name: "Desk Lamp",
    description: "Modern LED desk lamp suitable for study and work spaces.",
    price: 899,
    category: "Home",
    image: "https://placehold.co/400x300?text=Desk+Lamp",
    stock: 30,
  },
  {
    name: "Travel Water Bottle",
    description: "Reusable water bottle designed for travel, gym and everyday use.",
    price: 499,
    category: "Accessories",
    image: "https://placehold.co/400x300?text=Water+Bottle",
    stock: 40,
  },
  {
    name: "Digital Camera",
    description: "Compact digital camera for capturing everyday memories.",
    price: 5999,
    category: "Electronics",
    image: "https://placehold.co/400x300?text=Camera",
    stock: 8,
  },
];

async function seedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected!");

    const existingProducts = await Product.countDocuments();

    if (existingProducts > 0) {
      console.log("Products already exist in the database.");
      console.log("Skipping seed to avoid duplicate products.");
      return;
    }

    await Product.insertMany(sampleProducts);

    console.log("8 Sample Products Added Successfully!");
  } catch (error) {
    console.error("Error adding products:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB Disconnected.");
  }
}

seedProducts();
