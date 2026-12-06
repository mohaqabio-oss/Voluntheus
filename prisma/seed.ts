import { PrismaClient, GlobalRole, TeamRole, InitiativeStatus, TaskPriority, TaskStatus, SubmissionStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Voluntheus database with initial live records...");

  // 1. Master Admin Settings
  await prisma.masterAdminSettings.upsert({
    where: { id: "default" },
    update: { platformName: "Voluntheus" },
    create: {
      id: "default",
      platformName: "Voluntheus",
      supportEmail: "support@voluntheus.org",
      termsOfUse: "# Voluntheus Terms of Use\n\nWelcome to Voluntheus. By participating in our volunteer network and public portfolio system, you agree to uphold accurate hour reporting and honest community contributions.",
      privacyPolicy: "# Voluntheus Privacy Policy\n\nWe prioritize volunteer privacy. Only hours and verified work marked for public showcase are visible on your public portfolio page.",
      aboutUs: "Voluntheus connects mission-driven organizations with verified volunteers, creating undeniable proof of real-world impact.",
    },
  });

  const defaultPasswordHash = await bcrypt.hash("password123", 10);

  // 2. Master Admin User
  const masterAdmin = await prisma.user.upsert({
    where: { email: "admin@voluntheus.org" },
    update: {},
    create: {
      email: "admin@voluntheus.org",
      name: "Master Administrator",
      passwordHash: defaultPasswordHash,
      globalRole: GlobalRole.MASTER_ADMIN,
      telegramChatId: "123456789",
      telegramUsername: "voluntheus_master",
    },
  });

  // 3. Initial Organization / Team
  const team = await prisma.team.upsert({
    where: { slug: "cairo-tech-relief" },
    update: {},
    create: {
      name: "Cairo Tech Relief",
      slug: "cairo-tech-relief",
      description: "Grassroots technology and logistical relief network operating community emergency aid across Greater Cairo.",
      website: "https://cairotechrelief.org",
      isVerified: true,
    },
  });

  // 4. Team Admin User
  const teamAdmin = await prisma.user.upsert({
    where: { email: "team.admin@cairotech.org" },
    update: {},
    create: {
      email: "team.admin@cairotech.org",
      name: "Layla Mahmoud",
      passwordHash: defaultPasswordHash,
      globalRole: GlobalRole.USER,
      telegramChatId: "987654321",
      telegramUsername: "layla_admin",
    },
  });

  await prisma.teamMember.upsert({
    where: {
      teamId_userId: { teamId: team.id, userId: teamAdmin.id },
    },
    update: { role: TeamRole.TEAM_ADMIN },
    create: {
      teamId: team.id,
      userId: teamAdmin.id,
      role: TeamRole.TEAM_ADMIN,
    },
  });

  // 5. Volunteer User
  const volunteer = await prisma.user.upsert({
    where: { email: "omar@volunteer.org" },
    update: {},
    create: {
      email: "omar@volunteer.org",
      name: "Omar Al-Masri",
      passwordHash: defaultPasswordHash,
      globalRole: GlobalRole.USER,
      telegramChatId: "554433221",
      telegramUsername: "omar_volunteer",
      portfolioSlug: "omar-almasri",
      headline: "Emergency Logistics & Aid Coordinator",
      bio: "Dedicated field volunteer specializing in emergency food logistics, field census data, and community crisis response.",
      skills: ["Emergency Logistics", "Field Coordination", "Arabic Localisation", "Triage Operations"],
      isPortfolioPublic: true,
      totalVerifiedHours: 42.5,
    },
  });

  await prisma.teamMember.upsert({
    where: {
      teamId_userId: { teamId: team.id, userId: volunteer.id },
    },
    update: { role: TeamRole.VOLUNTEER },
    create: {
      teamId: team.id,
      userId: volunteer.id,
      role: TeamRole.VOLUNTEER,
    },
  });

  // 6. Sample Initiative
  const initiative = await prisma.initiative.upsert({
    where: {
      teamId_slug: { teamId: team.id, slug: "helwan-winter-aid" },
    },
    update: {},
    create: {
      teamId: team.id,
      title: "Helwan Community Aid Distribution",
      slug: "helwan-winter-aid",
      description: "Multi-week initiative organizing emergency logistical support and food parcel delivery for vulnerable families.",
      status: InitiativeStatus.ACTIVE,
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      createdById: teamAdmin.id,
    },
  });

  // 7. Sample Tasks
  const task1 = await prisma.task.create({
    data: {
      teamId: team.id,
      initiativeId: initiative.id,
      title: "Coordinate Warehouse Packaging & Weight Verification",
      description: "Oversee volunteer teams packaging food parcels and verify weight integrity according to the aid distribution manifest.",
      estimatedHours: 6.0,
      priority: TaskPriority.HIGH,
      status: TaskStatus.IN_REVIEW,
      deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      createdById: teamAdmin.id,
      assignedToId: volunteer.id,
    },
  });

  const task2 = await prisma.task.create({
    data: {
      teamId: team.id,
      initiativeId: initiative.id,
      title: "Arabic Field Translation for Triage Mobile App",
      description: "Review and translate strings in the mobile field intake tool into local Egyptian Arabic dialect for field intake volunteers.",
      estimatedHours: 8.0,
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.OPEN,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdById: teamAdmin.id,
      assignedToId: volunteer.id,
    },
  });

  // 8. Sample Submission Awaiting Approval
  await prisma.taskSubmission.create({
    data: {
      taskId: task1.id,
      volunteerId: volunteer.id,
      submittedHours: 6.5,
      notes: "Completed the warehouse packaging check for 240 boxes. Added 30 minutes extra due to supplier delay at the loading dock.",
      links: ["https://drive.google.com/drive/folders/sample-manifest"],
      status: SubmissionStatus.PENDING,
    },
  });

  console.log("✅ Voluntheus database seeded successfully with real multi-tenant records!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
