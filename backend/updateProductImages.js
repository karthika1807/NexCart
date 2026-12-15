
const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");

const imageUpdates = [
  {
    name: "Wireless Headphones",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
  },
  {
    name: "Smart Watch",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
  },
  {
    name: "Laptop Backpack",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
  },
  {
    name: "Running Shoes",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
  },
  {
    name: "Bluetooth Speaker",
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500",
  },
  {
    name: "Desk Lamp",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500",
  },
  {
    name: "Travel Water Bottle",
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500",
  },
  {
    name: "Digital Camera",
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500",
  },
];

async function updateImages() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected!");

    for (const item of imageUpdates) {
      const result = await Product.updateOne(
        { name: item.name },
        { $set: { image: item.image } }
      );

      console.log(`${item.name}: ${result.modifiedCount} updated`);
    }

    console.log("Product images updated!");
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB Disconnected.");
  }
}

updateImages();
