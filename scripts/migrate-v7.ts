import "dotenv/config";
import mysql from "mysql2/promise";

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "kekarjaya_security",
    multipleStatements: true,
  });

  console.log("Starting v7 migration: YouTube videos in gallery_photos...\n");

  try {
    await connection.query(
      "ALTER TABLE gallery_photos ADD COLUMN youtube_id VARCHAR(20) NULL AFTER filename"
    );
    console.log("✓ Added youtube_id column to gallery_photos");
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("Duplicate column name")) {
      console.log("✓ youtube_id column already exists, skipping");
    } else {
      throw err;
    }
  }

  try {
    await connection.query(
      "ALTER TABLE gallery_photos MODIFY filename VARCHAR(255) NULL"
    );
    console.log("✓ Made filename nullable (video items have no file)");
  } catch (err: unknown) {
    throw err;
  }

  console.log("\nMigration v7 complete!");
  await connection.end();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
