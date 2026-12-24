import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const id = process.env.OPENSTOCK_ORGANIZATION_ID || "local-demo";

try {
  await prisma.organization.upsert({
    where: { id },
    update: {},
    create: { id, name: process.env.OPENSTOCK_ORGANIZATION_NAME || "OpenStock Demo Workspace" }
  });
  console.log(`OpenStock organization ready: ${id}`);
} finally {
  await prisma.$disconnect();
}