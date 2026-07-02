import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const startTime = Date.now();
  const health: any = {
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "unknown",
    checks: {},
  };

  try {
    // Check 1: API is responding
    health.checks.api = {
      status: "ok",
      message: "API is responding",
    };

    // Check 2: Database connection
    try {
      await prisma.$connect();
      // Provider-agnostic: works whether DATABASE_URL points at Postgres or
      // MySQL (see MYSQL_MIGRATION_GUIDE.md). Both support SELECT version().
      const dbUrl = process.env.DATABASE_URL || "";
      const provider = dbUrl.startsWith("mysql") ? "mysql" : "postgresql";
      const dbVersion = await prisma.$queryRaw<Array<{ version: string }>>`
        SELECT version()
      `;
      health.checks.database = {
        status: "ok",
        message: "Database connected",
        provider,
        version: dbVersion[0]?.version?.split(",")[0] || "unknown",
      };
    } catch (dbError: any) {
      health.status = "degraded";
      health.checks.database = {
        status: "error",
        message: "Database connection failed",
        error: dbError.message,
      };
    }

    // Check 3: Tables exist
    try {
      const employeeCount = await prisma.employee.count();
      const deptCount = await prisma.department.count();

      health.checks.tables = {
        status: "ok",
        message: "Database tables accessible",
        data: {
          employees: employeeCount,
          departments: deptCount,
        },
      };

      if (employeeCount === 0 || deptCount === 0) {
        health.checks.tables.warning = "Database may need seeding";
      }
    } catch (tableError: any) {
      health.status = "degraded";
      health.checks.tables = {
        status: "error",
        message: "Tables not accessible - may need to run: npx prisma db push",
        error: tableError.message,
      };
    }

    // Check 4: Environment variables
    const hasDbUrl = !!process.env.DATABASE_URL;
    health.checks.environment = {
      status: hasDbUrl ? "ok" : "error",
      message: hasDbUrl
        ? "Environment variables configured"
        : "DATABASE_URL not set",
      variables: {
        DATABASE_URL: hasDbUrl ? "✓ set" : "✗ missing",
        NODE_ENV: process.env.NODE_ENV || "not set",
      },
    };

    if (!hasDbUrl) {
      health.status = "error";
    }

  } catch (error: any) {
    health.status = "error";
    health.error = error.message;
  } finally {
    await prisma.$disconnect();
  }

  // Calculate response time
  health.responseTime = `${Date.now() - startTime}ms`;

  // Determine HTTP status code
  const statusCode = health.status === "ok" ? 200 : health.status === "degraded" ? 207 : 500;

  return NextResponse.json(health, { status: statusCode });
}
