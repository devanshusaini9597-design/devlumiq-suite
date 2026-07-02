/**
 * One-off, idempotent script that wires `managerId` on employees who don't
 * have one yet, so the org chart renders a real reporting hierarchy instead
 * of a flat list of roots.
 *
 * Strategy (per department):
 *   1. Sort employees by designation.level (desc).
 *   2. The highest-level employee(s) in the department become the dept head
 *      (managerId stays NULL — they appear as roots in the org chart).
 *   3. Every other employee gets `managerId` set to a same-department peer
 *      whose level is strictly higher. We prefer the smallest level-step
 *      (level+1 if available) and balance load across candidates so each
 *      manager gets a reasonable number of direct reports.
 *
 * This script is **non-destructive**:
 *   - It only updates employees where `managerId IS NULL`.
 *   - It never deletes or overwrites an existing relationship.
 *
 * Usage (local against dev.db):
 *     npx tsx scripts/wire-managers.ts
 *
 * Usage (against production):
 *     DATABASE_URL="<prod url>" npx tsx scripts/wire-managers.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const employees = await prisma.employee.findMany({
    where: { managerId: null },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      departmentId: true,
      designation: { select: { level: true, title: true } },
    },
  });

  console.log(`Found ${employees.length} employees with no manager.`);

  // Group by department
  const byDept = new Map<string, typeof employees>();
  for (const e of employees) {
    if (!byDept.has(e.departmentId)) byDept.set(e.departmentId, []);
    byDept.get(e.departmentId)!.push(e);
  }

  let updates = 0;
  let rootsCount = 0;
  const reportLoad = new Map<string, number>();

  for (const [deptId, deptEmps] of byDept) {
    if (deptEmps.length === 0) continue;
    const sorted = [...deptEmps].sort(
      (a, b) => b.designation.level - a.designation.level,
    );
    const maxLevel = sorted[0].designation.level;

    for (const emp of sorted) {
      if (emp.designation.level === maxLevel) {
        rootsCount++;
        continue; // dept head — leave as root
      }

      // Manager candidates: same dept, strictly higher level
      const candidates = sorted.filter(
        (c) =>
          c.id !== emp.id &&
          c.designation.level > emp.designation.level,
      );
      if (candidates.length === 0) {
        rootsCount++; // no one to report to
        continue;
      }

      // Smallest level above this person
      const targetLevel = candidates.reduce(
        (min, c) =>
          c.designation.level < min ? c.designation.level : min,
        Number.POSITIVE_INFINITY,
      );
      const tier = candidates.filter(
        (c) => c.designation.level === targetLevel,
      );

      // Pick the candidate with the fewest direct reports so far (load balanced)
      tier.sort(
        (a, b) =>
          (reportLoad.get(a.id) ?? 0) - (reportLoad.get(b.id) ?? 0),
      );
      const manager = tier[0];

      await prisma.employee.update({
        where: { id: emp.id },
        data: { managerId: manager.id },
      });
      reportLoad.set(manager.id, (reportLoad.get(manager.id) ?? 0) + 1);
      updates++;
    }

    console.log(
      `  dept ${deptId}: ${deptEmps.length} people, ${
        sorted.filter((s) => s.designation.level === maxLevel).length
      } root(s) at L${maxLevel}`,
    );
  }

  console.log(`\nDone. Wired ${updates} manager relationships.`);
  console.log(`${rootsCount} employees remain at the top of the chart.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
