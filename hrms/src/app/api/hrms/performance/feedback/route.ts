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

const HR_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const RELATIONSHIPS = [
  "MANAGER",
  "PEER",
  "DIRECT_REPORT",
  "CROSS_FUNCTIONAL",
  "SELF",
] as const;

const STATUSES = ["PENDING", "SUBMITTED", "VIEWED"] as const;

const feedbackInclude = {
  subjectEmployee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true } },
    },
  },
  reviewerEmployee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true } },
    },
  },
} satisfies Prisma.Feedback360Include;

function formatFeedback(
  fb: Prisma.Feedback360GetPayload<{ include: typeof feedbackInclude }>,
  viewerRole: string,
  viewerId: string,
) {
  const ratings = fb.ratings ? JSON.parse(fb.ratings) : null;
  // If anonymous and viewer is NOT HR / NOT the subject, hide reviewer identity.
  const canSeeReviewer =
    !fb.isAnonymous ||
    HR_ROLES.includes(viewerRole) ||
    viewerId === fb.subjectEmployeeId;
  return {
    ...fb,
    ratings,
    reviewerEmployee: canSeeReviewer
      ? fb.reviewerEmployee
      : {
          id: "anonymous",
          employeeCode: null,
          firstName: "Anonymous",
          lastName: "",
          email: null,
          department: null,
          designation: null,
        },
  };
}

// GET /api/hrms/performance/feedback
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

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const subjectEmployeeId = searchParams.get("subjectEmployeeId") || "";
    const reviewerEmployeeId = searchParams.get("reviewerEmployeeId") || "";
    const relationship = searchParams.get("relationship") || "";
    const status = searchParams.get("status") || "";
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

    const where: Prisma.Feedback360WhereInput = { companyId }; // ✅ MANDATORY tenant filter

    if (role === "EMPLOYEE" && viewerEmployeeId) {
      // Employees see feedback they wrote OR feedback ABOUT them.
      where.OR = [
        { reviewerEmployeeId: viewerEmployeeId },
        { subjectEmployeeId: viewerEmployeeId, status: { in: ["SUBMITTED", "VIEWED"] } },
      ];
    } else if (role === "MANAGER" && viewerEmployeeId) {
      // Managers see their team's feedback (as subject) + theirs.
      const manager = await prisma.employee.findUnique({
        where: { id: viewerEmployeeId, companyId },
        include: { subordinates: { select: { id: true } } },
      });
      if (manager) {
        const teamIds = manager.subordinates.map((s) => s.id);
        teamIds.push(viewerEmployeeId);
        where.OR = [
          { reviewerEmployeeId: viewerEmployeeId },
          {
            subjectEmployeeId: { in: teamIds },
            status: { in: ["SUBMITTED", "VIEWED"] },
          },
        ];
      }
    }

    if (subjectEmployeeId && HR_ROLES.includes(role)) {
      where.subjectEmployeeId = subjectEmployeeId;
    }
    if (reviewerEmployeeId && HR_ROLES.includes(role)) {
      where.reviewerEmployeeId = reviewerEmployeeId;
    }
    if (relationship) where.relationship = relationship;
    if (status) where.status = status;

    const total = await prisma.feedback360.count({ where });
    const items = await prisma.feedback360.findMany({
      where,
      include: feedbackInclude,
      skip,
      take: limit,
      orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
    });
    const formatted = items.map((i) => formatFeedback(i, role , viewerEmployeeId ?? ""));

    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const relationshipBreakdown = await prisma.feedback360.groupBy({
        by: ["relationship"],
        where,
        _count: { relationship: true },
      });
      const statusBreakdown = await prisma.feedback360.groupBy({
        by: ["status"],
        where,
        _count: { status: true },
      });
      const submittedCount = await prisma.feedback360.count({
        where: { ...where, status: "SUBMITTED" },
      });
      const pendingCount = await prisma.feedback360.count({
        where: { ...where, status: "PENDING" },
      });
      const anonymousCount = await prisma.feedback360.count({
        where: { ...where, isAnonymous: true },
      });
      const uniqueGivers = await prisma.feedback360.findMany({
        where,
        select: { reviewerEmployeeId: true },
        distinct: ["reviewerEmployeeId"],
      });
      stats = {
        total,
        submitted: submittedCount,
        pending: pendingCount,
        anonymous: anonymousCount,
        contributors: uniqueGivers.length,
        relationshipBreakdown: relationshipBreakdown.map((r) => ({
          relationship: r.relationship,
          count: r._count.relationship,
        })),
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
      };
    }

    const response: Record<string, any> = {
      data: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: { relationships: RELATIONSHIPS, statuses: STATUSES },
      role,
    };
    if (stats) response.stats = stats;
    return NextResponse.json(response);
  } catch (error) {
    console.error("Feedback GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/performance/feedback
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

    const body = await request.json();
    const required = [
      "subjectEmployeeId",
      "reviewerEmployeeId",
      "relationship",
      "feedback",
    ];
    for (const f of required) {
      if (body[f] === undefined || body[f] === null || body[f] === "") {
        return NextResponse.json(
          { error: `Missing required field: ${f}` },
          { status: 400 },
        );
      }
    }

    if (body.subjectEmployeeId === body.reviewerEmployeeId &&
        body.relationship !== "SELF") {
      return NextResponse.json(
        { error: "Reviewer and subject must differ unless relationship is SELF" },
        { status: 400 },
      );
    }

    const [subject, reviewer] = await Promise.all([
      prisma.employee.findUnique({ where: { id: body.subjectEmployeeId, companyId } }),
      prisma.employee.findUnique({ where: { id: body.reviewerEmployeeId, companyId } }),
    ]);
    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }
    if (!reviewer) {
      return NextResponse.json({ error: "Reviewer not found" }, { status: 404 });
    }

    const submitted = body.status === "SUBMITTED" || body.submitNow === true;

    const created = await prisma.feedback360.create({
      data: {
        subjectEmployee: { connect: { id: body.subjectEmployeeId } },
        reviewerEmployee: { connect: { id: body.reviewerEmployeeId } },
        company: { connect: { id: companyId } }, // ✅ MANDATORY tenant filter
        isAnonymous: body.isAnonymous === true,
        relationship: body.relationship,
        strengths: body.strengths ?? "",
        areasForImprovement: body.areasForImprovement ?? "",
        feedback: body.feedback,
        ratings: body.ratings ? JSON.stringify(body.ratings) : null,
        status: submitted ? "SUBMITTED" : "PENDING",
        submittedAt: submitted ? new Date() : null,
      },
      include: feedbackInclude,
    });

    return NextResponse.json(
      {
        message: "Feedback created successfully",
        data: formatFeedback(created, role , body.reviewerEmployeeId),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Feedback POST API Error:", error);
    return NextResponse.json(
      { error: "Failed to create feedback" },
      { status: 500 },
    );
  }
}
