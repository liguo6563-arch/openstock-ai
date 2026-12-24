import { hash } from "bcryptjs";
import { PrismaClient, MembershipRole } from "@prisma/client";

const prisma = new PrismaClient();
const organizationId = process.env.OPENSTOCK_ORGANIZATION_ID || "local-demo";
const organizationName = process.env.OPENSTOCK_ORGANIZATION_NAME || "OpenStock Demo Workspace";

try {
  await prisma.organization.upsert({
    where: { id: organizationId },
    update: { name: organizationName },
    create: { id: organizationId, name: organizationName }
  });

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Organization ready. Set ADMIN_EMAIL and ADMIN_PASSWORD to provision the first owner account.");
    process.exitCode = 0;
  } else {
    if (password.length < 12) throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
    const passwordHash = await hash(password, 12);
    const user = await prisma.user.upsert({
      where: { email },
      update: { name: process.env.ADMIN_NAME || "Workspace Owner" },
      create: { email, passwordHash, name: process.env.ADMIN_NAME || "Workspace Owner" }
    });
    await prisma.membership.upsert({
      where: { userId_organizationId: { userId: user.id, organizationId } },
      update: { role: MembershipRole.OWNER },
      create: { userId: user.id, organizationId, role: MembershipRole.OWNER }
    });
    console.log(`Owner account provisioned for ${email} in workspace ${organizationId}.`);
  }
} finally {
  await prisma.$disconnect();
}
