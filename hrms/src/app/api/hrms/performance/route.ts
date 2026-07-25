import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { enforcePlanFeature } from "@/lib/plan-gate";
import { recordUsage } from "@/lib/usage-meter";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];

// GET /api/hrms/performance - Get performance reviews with filtering
export async function GET(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { searchParams } = new URL(request.url);

    // Resolve viewer employee id from authUser.id for role-based filtering
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Filters
    const employeeId = searchParams.get("employeeId") || "";
    const reviewerId = searchParams.get("reviewerId") || "";
    const reviewCycle = searchParams.get("reviewCycle") || "";
    const reviewType = searchParams.get("reviewType") || "";
    const status = searchParams.get("status") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Build where clause
    const where: Prisma.PerformanceReviewWhereInput = { companyId }; // ✅ MANDATORY tenant filter

    // Role-based filtering
    if (role === "EMPLOYEE" && viewerEmployeeId) {
      // Employees can see their own reviews or reviews they're conducting
      where.OR = [
        { employeeId: viewerEmployeeId },
        { reviewerId: viewerEmployeeId },
      ];
    } else if (role === "MANAGER" && viewerEmployeeId) {
      // Managers can see their team's reviews + their own + reviews they're conducting
      const manager = await prisma.employee.findUnique({
        where: { id: viewerEmployeeId, companyId },
        include: {
          subordinates: {
            select: { id: true },
          },
        },
      });

      if (manager) {
        const teamIds = manager.subordinates.map((s) => s.id);
        teamIds.push(viewerEmployeeId);
        where.OR = [
          { employeeId: { in: teamIds } },
          { reviewerId: viewerEmployeeId },
        ];
      }
    }
    // HR roles can see all performance reviews in their company

    // Employee filter (for HR roles)
    if (
      employeeId &&
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)
    ) {
      where.employeeId = employeeId;
    }

    // Reviewer filter
    if (reviewerId) {
      where.reviewerId = reviewerId;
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

    // Review cycle filter
    if (reviewCycle) {
      where.reviewCycle = reviewCycle;
    }

    // Review type filter
    if (reviewType) {
      where.reviewType = reviewType;
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Date range filter (by review period)
    if (startDate || endDate) {
      where.reviewPeriodStart = {};
      if (startDate) {
        where.reviewPeriodStart.gte = new Date(startDate);
      }
      if (endDate) {
        where.reviewPeriodStart.lte = new Date(endDate);
      }
    }

    // Get total count
    const total = await prisma.performanceReview.count({ where });

    // Get performance reviews
    const performanceReviews = await prisma.performanceReview.findMany({
      where,
      include: {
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
                level: true,
              },
            },
          },
        },
        reviewer: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            designation: {
              select: {
                title: true,
              },
            },
          },
        },
      },
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    // Parse JSON fields
    const formattedReviews = performanceReviews.map((review) => ({
      ...review,
      competencies: review.competencies ? JSON.parse(review.competencies) : [],
      goalAchievements: review.goalAchievements
        ? JSON.parse(review.goalAchievements)
        : [],
      strengths: review.strengths ? JSON.parse(review.strengths) : [],
      developmentAreas: review.developmentAreas
        ? JSON.parse(review.developmentAreas)
        : [],
    }));

    // Calculate statistics if requested
    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const statusBreakdown = await prisma.performanceReview.groupBy({
        by: ["status"],
        where,
        _count: {
          status: true,
        },
      });

      const ratingStats = await prisma.performanceReview.aggregate({
        where: {
          ...where,
          overallRating: { not: null },
        },
        _avg: {
          overallRating: true,
        },
        _min: {
          overallRating: true,
        },
        _max: {
          overallRating: true,
        },
      });

      // Get review type breakdown
      const reviewTypeBreakdown = await prisma.performanceReview.groupBy({
        by: ["reviewType"],
        where,
        _count: {
          reviewType: true,
        },
      });

      // Get cycle breakdown
      const cycleBreakdown = await prisma.performanceReview.groupBy({
        by: ["reviewCycle"],
        where,
        _count: {
          reviewCycle: true,
        },
      });

      // Get overdue reviews
      const today = new Date();
      const overdueReviews = await prisma.performanceReview.count({
        where: {
          ...where,
          dueDate: { lt: today },
          status: { notIn: ["COMPLETED", "CLOSED"] },
        },
      });

      // Get rating distribution (if HR role)
      let ratingDistribution = null;
      if (["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)) {
        const reviews = await prisma.performanceReview.findMany({
          where: {
            ...where,
            overallRating: { not: null },
          },
          select: {
            overallRating: true,
          },
        });

        const distribution: { [key: string]: number } = {};
        reviews.forEach((r) => {
          const rating = Math.floor(r.overallRating!);
          distribution[rating] = (distribution[rating] || 0) + 1;
        });

        ratingDistribution = Object.entries(distribution).map(
          ([rating, count]) => ({
            rating: parseInt(rating),
            count,
          }),
        );
      }

      stats = {
        total,
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
        reviewTypeBreakdown: reviewTypeBreakdown.map((r) => ({
          type: r.reviewType,
          count: r._count.reviewType,
        })),
        cycleBreakdown: cycleBreakdown.map((c) => ({
          cycle: c.reviewCycle,
          count: c._count.reviewCycle,
        })),
        ratingStats: {
          average: ratingStats._avg.overallRating || 0,
          min: ratingStats._min.overallRating || 0,
          max: ratingStats._max.overallRating || 0,
        },
        ratingDistribution,
        overdueReviews,
      };
    }

    // Get unique values for filter dropdowns
    const reviewCycles = await prisma.performanceReview.findMany({
      where: { companyId },
      select: {
        reviewCycle: true,
      },
      distinct: ["reviewCycle"],
    });

    const reviewTypes = ["SELF", "MANAGER", "360", "PEER", "GOAL_BASED"];
    const statuses = [
      "SCHEDULED",
      "SELF_REVIEW",
      "MANAGER_REVIEW",
      "CALIBRATION",
      "COMPLETED",
      "CLOSED",
    ];

    const response: Record<string, any> = {
      data: formattedReviews,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        reviewCycles: reviewCycles.map((r) => r.reviewCycle),
        reviewTypes,
        statuses,
      },
      role,
    };

    if (stats) {
      response.stats = stats;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Performance Reviews API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch performance reviews" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/performance - Create new performance review
export async function POST(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    // Check permissions - HR and Managers can create reviews
    if (!["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"].includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions to create performance review" },
        { status: 403 },
      );
    }

    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      "employeeId",
      "reviewerId",
      "reviewCycle",
      "reviewType",
      "reviewPeriodStart",
      "reviewPeriodEnd",
      "dueDate",
      "ratingScale",
    ];

    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 },
        );
      }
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

    // Check if reviewer exists
    const reviewer = await prisma.employee.findFirst({
      where: { id: body.reviewerId, companyId }, // ✅ MANDATORY tenant filter
    });

    if (!reviewer) {
      return NextResponse.json(
        { error: "Reviewer not found" },
        { status: 404 },
      );
    }

    // Check for existing review for same cycle
    const existingReview = await prisma.performanceReview.findFirst({
      where: {
        employeeId: body.employeeId,
        companyId, // ✅ MANDATORY tenant filter
        reviewCycle: body.reviewCycle,
        reviewType: body.reviewType,
      },
    });

    if (existingReview) {
      return NextResponse.json(
        {
          error:
            "Performance review already exists for this employee and cycle",
        },
        { status: 409 },
      );
    }

    // Prepare performance review data
    const performanceReviewData: Prisma.PerformanceReviewCreateInput = {
      employee: {
        connect: { id: body.employeeId },
      },
      reviewer: {
        connect: { id: body.reviewerId },
      },
      company: { connect: { id: companyId } }, // ✅ MANDATORY tenant filter
      reviewCycle: body.reviewCycle,
      reviewType: body.reviewType,
      reviewPeriodStart: new Date(body.reviewPeriodStart),
      reviewPeriodEnd: new Date(body.reviewPeriodEnd),
      dueDate: new Date(body.dueDate),
      ratingScale: parseInt(body.ratingScale),
      status: body.status || "SCHEDULED",
      overallRating: body.overallRating ? parseFloat(body.overallRating) : null,
      competencies: body.competencies
        ? JSON.stringify(body.competencies)
        : JSON.stringify([]),
      goalAchievements: body.goalAchievements
        ? JSON.stringify(body.goalAchievements)
        : JSON.stringify([]),
      strengths: body.strengths
        ? JSON.stringify(body.strengths)
        : JSON.stringify([]),
      developmentAreas: body.developmentAreas
        ? JSON.stringify(body.developmentAreas)
        : JSON.stringify([]),
      selfComments: body.selfComments || null,
      managerComments: body.managerComments || null,
      employeeComments: body.employeeComments || null,
      promotionRecommended: body.promotionRecommended || null,
      salaryIncrement: body.salaryIncrement
        ? parseFloat(body.salaryIncrement)
        : null,
      bonus: body.bonus ? parseFloat(body.bonus) : null,
    };

    // Create performance review
    const performanceReview = await prisma.performanceReview.create({
      data: performanceReviewData,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            department: {
              select: {
                name: true,
                code: true,
              },
            },
            designation: {
              select: {
                title: true,
              },
            },
          },
        },
        reviewer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Parse JSON fields for response
    const formattedReview = {
      ...performanceReview,
      competencies: JSON.parse(performanceReview.competencies),
      goalAchievements: JSON.parse(performanceReview.goalAchievements),
      strengths: JSON.parse(performanceReview.strengths),
      developmentAreas: JSON.parse(performanceReview.developmentAreas),
    };

    return NextResponse.json(
      {
        message: "Performance review created successfully",
        data: formattedReview,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Performance Review API Error:", error);
    return NextResponse.json(
      { error: "Failed to create performance review" },
      { status: 500 },
    );
  }
}
