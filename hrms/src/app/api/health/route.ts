import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanHttpUrl, PRODUCTION_URLS } from "@/lib/platform-urls";
import { ensureAppMysqlSchema } from "@/lib/ensure-app-mysql-schema";

function allowedOrigins(): string[] {
  const landing =
    cleanHttpUrl(process.env.NEXT_PUBLIC_LANDING_URL, PRODUCTION_URLS.landing) ||
    PRODUCTION_URLS.landing;
  return [landing, "http://localhost:3000", "http://127.0.0.1:3000"];
}

function withCors(request: NextRequest, response: NextResponse): NextResponse {
  const origin = request.headers.get("origin") || "";
  if (origin && allowedOrigins().includes(origin.replace(/\/$/, ""))) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    response.headers.set("Vary", "Origin");
  }
  return response;
}

export async function OPTIONS(request: NextRequest) {
  return withCors(request, new NextResponse(null, { status: 204 }));
}

export async function GET(request: NextRequest) {
  await ensureAppMysqlSchema().catch((err) =>
    console.warn("[health] mysql schema ensure failed", err),
  );
  const startTime = Date.now();
  const health: Record<string, unknown> = {
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "unknown",
    checks: {} as Record<string, unknown>,
  };
  const checks = health.checks as Record<string, unknown>;

  try {
    checks.api = {
      status: "ok",
      message: "API is responding",
    };

    try {
      await prisma.$queryRaw`SELECT 1`;
      const dbUrl = process.env.DATABASE_URL || "";
      const provider = dbUrl.startsWith("mysql")
        ? "mysql"
        : dbUrl.startsWith("file:") || dbUrl.startsWith("sqlite")
          ? "sqlite"
          : "postgresql";
      checks.database = {
        status: "ok",
        message: "Database connected",
        provider,
      };
    } catch (dbError: unknown) {
      health.status = "degraded";
      checks.database = {
        status: "error",
        message: "Database connection failed",
        error: dbError instanceof Error ? dbError.message : "unknown",
      };
    }

    try {
      const employeeCount = await prisma.employee.count();
      const deptCount = await prisma.department.count();

      checks.tables = {
        status: "ok",
        message: "Database tables accessible",
        data: {
          employees: employeeCount,
          departments: deptCount,
        },
      };

      if (employeeCount === 0 || deptCount === 0) {
        (checks.tables as Record<string, unknown>).warning = "Database may need seeding";
      }
    } catch (tableError: unknown) {
      health.status = "degraded";
      checks.tables = {
        status: "error",
        message: "Tables not accessible - may need to run: npx prisma db push",
        error: tableError instanceof Error ? tableError.message : "unknown",
      };
    }

    const hasDbUrl = !!process.env.DATABASE_URL;
    checks.environment = {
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
  } catch (error: unknown) {
    health.status = "error";
    health.error = error instanceof Error ? error.message : "unknown";
  }

  health.responseTime = `${Date.now() - startTime}ms`;

  const statusCode =
    health.status === "ok" ? 200 : health.status === "degraded" ? 207 : 500;

  return withCors(request, NextResponse.json(health, { status: statusCode }));
}
