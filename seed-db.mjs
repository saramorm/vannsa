import { initializeApp } from "firebase/app";
import { getDatabase, ref, set } from "firebase/database";
import fs from "fs";
import dotenv from "dotenv";

// Load env variables
dotenv.config({ path: ".env.local" });

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  databaseURL: "https://vannsa-61f76-default-rtdb.asia-southeast1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
const rtdb = getDatabase(app);

async function seed() {
  try {
    const data = JSON.parse(fs.readFileSync("./demo.json", "utf8"));
    console.log("Starting upload of structured database...");

    // 1. Clear and Set Categories
    console.log("Seeding categories...");
    await set(ref(rtdb, 'categories'), data.categories);

    // 2. Clear and Set Products
    console.log("Seeding products...");
    await set(ref(rtdb, 'products'), data.products);

    console.log("\n🚀 Structured Database successfully populated!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  }
}

seed();
