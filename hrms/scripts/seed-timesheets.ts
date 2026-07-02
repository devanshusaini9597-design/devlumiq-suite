/**
 * Seeds Timesheet rows for the last 10 weeks across ~80 active employees.
 * Idempotent-ish: clears existing Timesheet rows first, then inserts a fresh set.
 * Run: npx tsx scripts/seed-timesheets.ts
 */

// @ts-ignore - dotenv types resolution under bundler moduleResolution
import { config as loadEnv } from "dotenv";
import { existsSync } from "fs";
import { resolve } from "path";

if (existsSync(resolve(process.cwd(), ".env.local"))) {
  loadEnv({ path: ".env.local", override: true });
} else {
  loadEnv({ override: true });
}

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function startOfWeek(d: Date) {
  const day = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((day + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  console.log("⏳ Seeding timesheets...");

  const employees = await prisma.employee.findMany({
    where: { employmentStatus: "ACTIVE" },
    select: { id: true, firstName: true, lastName: true },
    take: 80,
  });

  if (employees.length === 0) {
    console.error("No active employees — run the main seed first.");
    return;
  }

  await prisma.timesheet.deleteMany();

  const projects = [
    "Platform Migration",
    "Customer Portal v2",
    "Mobile App",
    "Internal Tools",
    "Q2 Roadmap",
    "Bug Triage",
    "Onboarding Refresh",
  ];
  const tasks = [
    "Implementation",
    "Code review",
    "Design",
    "Meetings",
    "Testing",
    "Documentation",
    "Bugfix",
  ];

  const today = new Date();
  const thisWeekStart = startOfWeek(today);

  let created = 0;

  for (let weekOffset = -9; weekOffset <= 0; weekOffset++) {
    const weekStart = new Date(thisWeekStart);
    weekStart.setDate(weekStart.getDate() + weekOffset * 7);

    for (const emp of employees) {
      // Skip a small fraction so not every employee fills every week
      if (weekOffset !== 0 && Math.random() < 0.1) continue;

      const totalHours = randomInt(28, 46) + Math.random();
      const billableHours = Math.max(
        0,
        Math.min(totalHours, totalHours * (0.55 + Math.random() * 0.4)),
      );

      // Status logic
      let status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
      if (weekOffset === 0) {
        status = pick(["DRAFT", "DRAFT", "SUBMITTED"]);
      } else if (weekOffset === -1) {
        status = pick(["SUBMITTED", "SUBMITTED", "APPROVED", "REJECTED"]);
      } else {
        status = pick([
          "APPROVED",
          "APPROVED",
          "APPROVED",
          "APPROVED",
          "REJECTED",
        ]);
      }

      // Build daily entries for Mon..Fri
      const entries: Array<{
        date: string;
        project: string;
        task: string;
        hours: number;
        billable: boolean;
        notes?: string;
      }> = [];
      let remaining = totalHours;
      for (let day = 0; day < 5; day++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + day);
        const dailyTarget =
          day === 4 ? remaining : Math.min(remaining, randomInt(6, 10));
        if (dailyTarget <= 0) break;
        const project = pick(projects);
        const task = pick(tasks);
        const billable = Math.random() < 0.7;
        entries.push({
          date: date.toISOString().slice(0, 10),
          project,
          task,
          hours: Math.round(dailyTarget * 10) / 10,
          billable,
        });
        remaining -= dailyTarget;
      }

      const submittedAt =
        status === "DRAFT"
          ? null
          : new Date(weekStart.getTime() + 6 * 86400000 + 18 * 3600000);
      const approvedAt =
        status === "APPROVED" || status === "REJECTED"
          ? new Date(weekStart.getTime() + 8 * 86400000)
          : null;
      const approverId =
        status === "APPROVED" || status === "REJECTED"
          ? pick(employees).id
          : null;

      await prisma.timesheet.create({
        data: {
          employeeId: emp.id,
          weekStartDate: weekStart,
          entries: JSON.stringify(entries),
          totalHours: Math.round(totalHours * 10) / 10,
          billableHours: Math.round(billableHours * 10) / 10,
          status,
          submittedAt,
          approvedBy: approverId,
          approvedAt,
          notes:
            status === "REJECTED"
              ? "Please add billable flags and re-submit."
              : null,
        },
      });
      created++;
    }
  }

  console.log(`✅ Created ${created} timesheets across ${employees.length} employees and 10 weeks.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
