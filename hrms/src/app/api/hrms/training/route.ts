import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];

function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try { return JSON.parse(str) as T; } catch { return fallback; }
}

// GET /api/hrms/training - Get training programs and enrollments
export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const type = searchParams.get("type") || "program"; // program or enrollment
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const status = searchParams.get("status") || "";
    const employeeId = searchParams.get("employeeId") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const deliveryMode = searchParams.get("deliveryMode") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Resolve viewer employee id from authUser.id for role-based filtering
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    if (type === "enrollment") {
      // Get Training Enrollments
      const where: Prisma.TrainingEnrollmentWhereInput = { companyId }; // ✅ MANDATORY tenant filter

      // Role-based filtering
      if (role === "EMPLOYEE" && viewerEmployeeId) {
        where.employeeId = viewerEmployeeId;
      } else if (role === "MANAGER" && viewerEmployeeId) {
        const manager = await prisma.employee.findUnique({
          where: { id: viewerEmployeeId, companyId },
          include: { subordinates: { select: { id: true } } },
        });
        if (manager) {
          const teamIds = manager.subordinates.map((s) => s.id);
          teamIds.push(viewerEmployeeId);
          where.employeeId = { in: teamIds };
        }
      }
      // HR roles can see all enrollments in their company

      // Employee filter
      if (
        employeeId &&
        ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)
      ) {
        where.employeeId = employeeId;
      }

      // Department filter
      if (departmentId) {
        const deptEmployees = await prisma.employee.findMany({
          where: { departmentId, companyId },
          select: { id: true },
        });
        const employeeIds = deptEmployees.map((e) => e.id);
        where.employeeId = { in: employeeIds };
      }

      // Status filter
      if (status) {
        where.status = status;
      }

      // Get total count
      const total = await prisma.trainingEnrollment.count({ where });

      // Get enrollments
      const enrollments = await prisma.trainingEnrollment.findMany({
        where,
        include: {
          training: {
            select: {
              id: true,
              title: true,
              description: true,
              category: true,
              deliveryMode: true,
              duration: true,
              provider: true,
              providerName: true,
              startDate: true,
              endDate: true,
              status: true,
            },
          },
          employee: {
            select: {
              id: true,
              employeeCode: true,
              firstName: true,
              lastName: true,
              email: true,
              department: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
              designation: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
        skip,
        take: limit,
        orderBy: { enrolledAt: "desc" },
      });

      // Calculate statistics if requested
      let stats: Record<string, any> | null = null;
      if (includeStats) {
        const statusBreakdown = await prisma.trainingEnrollment.groupBy({
          by: ["status"],
          where,
          _count: {
            status: true,
          },
        });

        const completionStats = await prisma.trainingEnrollment.aggregate({
          where: {
            ...where,
            status: "COMPLETED",
          },
          _avg: {
            assessmentScore: true,
            progressPercentage: true,
          },
        });

        const mandatoryCount = await prisma.trainingEnrollment.count({
          where: {
            ...where,
            mandatory: true,
          },
        });

        const passedCount = await prisma.trainingEnrollment.count({
          where: {
            ...where,
            passed: true,
          },
        });

        stats = {
          total,
          statusBreakdown: statusBreakdown.map((s) => ({
            status: s.status,
            count: s._count.status,
          })),
          avgAssessmentScore: completionStats._avg.assessmentScore || 0,
          avgProgress: completionStats._avg.progressPercentage || 0,
          mandatoryTrainings: mandatoryCount,
          passedTrainings: passedCount,
        };
      }

      // Get unique statuses for filter dropdown
      const statuses = [
        "ENROLLED",
        "IN_PROGRESS",
        "COMPLETED",
        "DROPPED",
        "NO_SHOW",
      ];

      const response: Record<string, any> = {
        data: enrollments,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
        filters: {
          statuses,
        },
        role,
      };

      if (stats) {
        response.stats = stats;
      }

      return NextResponse.json(response);
    } else {
      // Get Training Programs
      const where: Prisma.TrainingProgramWhereInput = { companyId }; // ✅ MANDATORY tenant filter

      // Search filter
      if (search) {
        where.OR = [
          { title: { contains: search } },
          { description: { contains: search } },
          { providerName: { contains: search } },
        ];
      }

      // Category filter
      if (category) {
        where.category = category;
      }

      // Status filter
      if (status) {
        where.status = status;
      }

      // Delivery mode filter
      if (deliveryMode) {
        where.deliveryMode = deliveryMode;
      }

      // Date range filter
      if (startDate || endDate) {
        where.startDate = {};
        if (startDate) {
          where.startDate.gte = new Date(startDate);
        }
        if (endDate) {
          where.startDate.lte = new Date(endDate);
        }
      }

      // Get total count
      const total = await prisma.trainingProgram.count({ where });

      // Get training programs
      const trainingPrograms = await prisma.trainingProgram.findMany({
        where,
        include: {
          _count: {
            select: {
              enrollments: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      });

      // Parse JSON fields and add enrollment stats
      const formattedPrograms = await Promise.all(
        trainingPrograms.map(async (program) => {
          // Get enrollment statistics for each program
          const enrollmentStats = await prisma.trainingEnrollment.groupBy({
            by: ["status"],
            where: {
              trainingId: program.id,
              companyId, // ✅ MANDATORY tenant filter
            },
            _count: {
              status: true,
            },
          });

          // Calculate completion rate
          const completedCount =
            enrollmentStats.find((s) => s.status === "COMPLETED")?._count
              .status || 0;
          const totalEnrollments = program._count.enrollments;
          const completionRate =
            totalEnrollments > 0
              ? ((completedCount / totalEnrollments) * 100).toFixed(1)
              : "0";

          return {
            ...program,
            objectives: safeJsonParse<unknown[]>(program.objectives, []),
            prerequisites: safeJsonParse<unknown>(program.prerequisites, null),
            materials: safeJsonParse<unknown>(program.materials, null),
            enrollmentStats: enrollmentStats.map((s) => ({
              status: s.status,
              count: s._count.status,
            })),
            completionRate: parseFloat(completionRate),
          };
        }),
      );

      // Calculate statistics if requested
      let stats: Record<string, any> | null = null;
      if (includeStats) {
        const statusBreakdown = await prisma.trainingProgram.groupBy({
          by: ["status"],
          where,
          _count: {
            status: true,
          },
        });

        const categoryBreakdown = await prisma.trainingProgram.groupBy({
          by: ["category"],
          where,
          _count: {
            category: true,
          },
        });

        const deliveryBreakdown = await prisma.trainingProgram.groupBy({
          by: ["deliveryMode"],
          where,
          _count: {
            deliveryMode: true,
          },
        });

        const providerBreakdown = await prisma.trainingProgram.groupBy({
          by: ["provider"],
          where,
          _count: {
            provider: true,
          },
        });

        // Get total enrollments across all programs
        const totalEnrollments = await prisma.trainingEnrollment.count({
          where: {
            training: where,
            companyId, // ✅ MANDATORY tenant filter
          },
        });

        // Get completion statistics
        const completedEnrollments = await prisma.trainingEnrollment.count({
          where: {
            training: where,
            status: "COMPLETED",
            companyId, // ✅ MANDATORY tenant filter
          },
        });

        const avgRating = await prisma.trainingEnrollment.aggregate({
          where: {
            training: where,
            rating: { not: null },
            companyId, // ✅ MANDATORY tenant filter
          },
          _avg: {
            rating: true,
          },
        });

        stats = {
          total,
          statusBreakdown: statusBreakdown.map((s) => ({
            status: s.status,
            count: s._count.status,
          })),
          categoryBreakdown: categoryBreakdown.map((c) => ({
            category: c.category,
            count: c._count.category,
          })),
          deliveryBreakdown: deliveryBreakdown.map((d) => ({
            mode: d.deliveryMode,
            count: d._count.deliveryMode,
          })),
          providerBreakdown: providerBreakdown.map((p) => ({
            provider: p.provider,
            count: p._count.provider,
          })),
          totalEnrollments,
          completedEnrollments,
          avgRating: avgRating._avg.rating || 0,
          overallCompletionRate:
            totalEnrollments > 0
              ? ((completedEnrollments / totalEnrollments) * 100).toFixed(1)
              : "0",
        };
      }

      // Get unique values for filter dropdowns
      const categories = [
        "TECHNICAL",
        "SOFT_SKILLS",
        "COMPLIANCE",
        "LEADERSHIP",
        "ONBOARDING",
        "OTHER",
      ];

      const statuses = [
        "DRAFT",
        "SCHEDULED",
        "ACTIVE",
        "COMPLETED",
        "CANCELLED",
      ];

      const deliveryModes = ["ONLINE", "IN_PERSON", "BLENDED", "SELF_PACED"];

      const response: Record<string, any> = {
        data: formattedPrograms,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
        filters: {
          categories,
          statuses,
          deliveryModes,
        },
        role,
      };

      if (stats) {
        response.stats = stats;
      }

      return NextResponse.json(response);
    }
  } catch (error) {
    console.error("Training API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch training data" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/training - Create new training program or enrollment
export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const body = await request.json();
    const type = body.type || "program"; // program or enrollment

    if (type === "enrollment") {
      // Create Training Enrollment
      // Validate required fields
      const requiredFields = ["trainingId", "employeeId"];

      for (const field of requiredFields) {
        if (!body[field]) {
          return NextResponse.json(
            { error: `Missing required field: ${field}` },
            { status: 400 },
          );
        }
      }

      // Check if training program exists
      const training = await prisma.trainingProgram.findFirst({
        where: { id: body.trainingId, companyId }, // ✅ MANDATORY tenant filter
      });

      if (!training) {
        return NextResponse.json(
          { error: "Training program not found" },
          { status: 404 },
        );
      }

      // Check if employee exists
      const employee = await prisma.employee.findFirst({
        where: { id: body.employeeId, companyId }, // ✅ MANDATORY tenant filter
      });

      if (!employee) {
        return NextResponse.json(
          { error: "Employee not found" },
          { status: 404 },
        );
      }

      // Check if already enrolled
      const existingEnrollment = await prisma.trainingEnrollment.findFirst({
        where: {
          trainingId: body.trainingId,
          employeeId: body.employeeId,
          companyId, // ✅ MANDATORY tenant filter
        },
      });

      if (existingEnrollment) {
        return NextResponse.json(
          { error: "Employee already enrolled in this training" },
          { status: 409 },
        );
      }

      // Check capacity if available
      if (training.maxParticipants) {
        const currentEnrollments = await prisma.trainingEnrollment.count({
          where: {
            trainingId: body.trainingId,
            status: { in: ["ENROLLED", "IN_PROGRESS"] },
            companyId, // ✅ MANDATORY tenant filter
          },
        });

        if (currentEnrollments >= training.maxParticipants) {
          return NextResponse.json(
            { error: "Training program is at full capacity" },
            { status: 400 },
          );
        }
      }

      // Prepare enrollment data
      const enrollmentData: Prisma.TrainingEnrollmentCreateInput = {
        training: {
          connect: { id: body.trainingId },
        },
        employee: {
          connect: { id: body.employeeId },
        },
        company: { connect: { id: companyId } }, // ✅ MANDATORY tenant filter
        enrolledAt: new Date(),
        enrolledBy: body.enrolledBy || null,
        mandatory: body.mandatory || false,
        status: body.status || "ENROLLED",
        progressPercentage: 0,
        passed: false,
      };

      // Create enrollment
      const enrollment = await prisma.trainingEnrollment.create({
        data: enrollmentData,
        include: {
          training: {
            select: {
              id: true,
              title: true,
              category: true,
              duration: true,
            },
          },
          employee: {
            select: {
              id: true,
              employeeCode: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      return NextResponse.json(
        {
          message: "Training enrollment created successfully",
          data: enrollment,
        },
        { status: 201 },
      );
    } else {
      // Create Training Program
      // Check permissions - only HR can create training programs
      if (!["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)) {
        return NextResponse.json(
          { error: "Insufficient permissions to create training program" },
          { status: 403 },
        );
      }

      // Validate required fields
      const requiredFields = [
        "title",
        "category",
        "deliveryMode",
        "duration",
        "provider",
      ];

      for (const field of requiredFields) {
        if (!body[field]) {
          return NextResponse.json(
            { error: `Missing required field: ${field}` },
            { status: 400 },
          );
        }
      }

      // Prepare training program data
      const trainingData: Prisma.TrainingProgramCreateInput = {
        title: body.title,
        description: body.description || null,
        category: body.category,
        deliveryMode: body.deliveryMode,
        duration: parseFloat(body.duration),
        provider: body.provider,
        providerName: body.providerName || null,
        trainerId: body.trainerId || null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        isRecurring: body.isRecurring || false,
        recurringPattern: body.recurringPattern || null,
        maxParticipants: body.maxParticipants
          ? parseInt(body.maxParticipants)
          : null,
        costPerEmployee: body.costPerEmployee
          ? parseFloat(body.costPerEmployee)
          : null,
        objectives: body.objectives
          ? JSON.stringify(body.objectives)
          : JSON.stringify([]),
        prerequisites: body.prerequisites
          ? JSON.stringify(body.prerequisites)
          : null,
        materials: body.materials ? JSON.stringify(body.materials) : null,
        status: body.status || "DRAFT",
        company: { connect: { id: companyId } }, // ✅ MANDATORY tenant filter
      };

      // Create training program
      const trainingProgram = await prisma.trainingProgram.create({
        data: trainingData,
        include: {
          _count: {
            select: {
              enrollments: true,
            },
          },
        },
      });

      // Parse JSON fields for response
      const formattedProgram = {
        ...trainingProgram,
        objectives: safeJsonParse<unknown[]>(trainingProgram.objectives, []),
        prerequisites: safeJsonParse<unknown>(trainingProgram.prerequisites, null),
        materials: safeJsonParse<unknown>(trainingProgram.materials, null),
      };

      return NextResponse.json(
        {
          message: "Training program created successfully",
          data: formattedProgram,
        },
        { status: 201 },
      );
    }
  } catch (error) {
    console.error("Create Training API Error:", error);
    return NextResponse.json(
      { error: "Failed to create training data" },
      { status: 500 },
    );
  }
}
