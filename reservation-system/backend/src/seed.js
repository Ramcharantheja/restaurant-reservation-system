// Seeds a default admin account and a starting set of tables.
// Run with: npm run seed
require("dotenv").config();
const connectDB = require("./config/db");
const User = require("./models/User");
const Table = require("./models/Table");

const DEFAULT_TABLES = [
  { tableNumber: 1, capacity: 2 },
  { tableNumber: 2, capacity: 2 },
  { tableNumber: 3, capacity: 4 },
  { tableNumber: 4, capacity: 4 },
  { tableNumber: 5, capacity: 6 },
  { tableNumber: 6, capacity: 8 },
];

const seed = async () => {
  await connectDB();

  const adminEmail = "admin@restaurant.com";
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: "Restaurant Admin",
      email: adminEmail,
      password: "Admin@123",
      role: "admin",
    });
    console.log(`Admin created -> email: ${adminEmail}, password: Admin@123`);
  } else {
    console.log("Admin already exists, skipping.");
  }

  for (const t of DEFAULT_TABLES) {
    const exists = await Table.findOne({ tableNumber: t.tableNumber });
    if (!exists) {
      await Table.create(t);
    }
  }
  console.log(`Seeded ${DEFAULT_TABLES.length} tables (skipping any that already existed).`);

  console.log("Seeding complete.");
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
