import "dotenv/config";
import { randomBytes, scryptSync } from "crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const name = "Administrator SPK";

  const existing = await prisma.adminUser.findUnique({ where: { username } });
  if (existing) {
    await prisma.adminUser.update({
      where: { username },
      data: {
        name,
        passwordHash: hashPassword(password),
        isActive: true,
      },
    });
    console.log(`Admin account updated: username=${username}`);
  } else {
    await prisma.adminUser.create({
      data: {
        username,
        name,
        passwordHash: hashPassword(password),
        role: "admin",
        isActive: true,
      },
    });
    console.log(`Admin account created: username=${username}`);
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Failed to seed admin:", err);
  process.exit(1);
});
