import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { sendEmail, generateLeaveStatusEmail } from "@/lib/email";
import { createNotification } from "@/lib/hrms-notify";

// GET /api/hrms/leave/[id] - Get single leave request
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Leave request ID is required" },
        { status: 400 },
      );
    }

    const leaveRequest = await prisma.leaveRequest.findFirst({
      where: { id, ...(companyId ? { employee: { companyId } } : {}) },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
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
            manager: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        leaveType: {
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
            color: true,
            paid: true,
            requiresApproval: true,
            approverLevels: true,
          },
        },
      },
    });

    if (!leaveRequest) {
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 },
      );
    }

    // Check if user has permission to view this leave request
    if (role === "EMPLOYEE" && leaveRequest.employeeId !== currentEmployeeId) {
      return NextResponse.json(
        { error: "You don't have permission to view this leave request" },
        { status: 403 },
      );
    }

    // Get leave balance for this employee and leave type
    const currentYear = new Date().getFullYear();
    const leaveBalance = await prisma.leaveBalance.findFirst({
      where: {
        employeeId: leaveRequest.employeeId,
        leaveTypeId: leaveRequest.leaveTypeId,
        year: currentYear,
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    return NextResponse.json({
      data: leaveRequest,
      leaveBalance,
      role,
    });
  } catch (error) {
    console.error("Get Leave Request API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leave request" },
      { status: 500 },
    );
  }
}

// PUT /api/hrms/leave/[id] - Update leave request (approve/reject/cancel)
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const { id } = await context.params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: "Leave request ID is required" },
        { status: 400 },
      );
    }

    // Check if leave request exists
    const existingLeave = await prisma.leaveRequest.findFirst({
      where: { id, employee: { companyId } },
      include: {
        employee: {
          include: {
            manager: true,
          },
        },
        leaveType: true,
      },
    });

    if (!existingLeave) {
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 },
      );
    }

    const updateData: any = {};

    // Handle different action types
    const action = body.action; // approve, reject, cancel, withdraw, update

    if (action === "approve") {
      // Check if user has permission to approve
      const canApprove =
        ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role) ||
        (role === "MANAGER" &&
          existingLeave.level1ApproverId === currentEmployeeId);

      if (!canApprove) {
        return NextResponse.json(
          { error: "Insufficient permissions to approve leave request" },
          { status: 403 },
        );
      }

      // Determine which approval level
      if (
        existingLeave.level1ApproverId === currentEmployeeId ||
        ["SUPER_ADMIN", "HR_ADMIN"].includes(role)
      ) {
        // Level 1 approval
        updateData.level1Status = "APPROVED";
        updateData.level1ApprovedAt = new Date();

        // If only one level of approval required, mark as approved
        if (
          existingLeave.leaveType.approverLevels === 1 ||
          ["SUPER_ADMIN", "HR_ADMIN"].includes(role)
        ) {
          updateData.status = "APPROVED";
          updateData.balanceDeducted = true;
        } else {
          // Move to level 2 approval
          updateData.level2Status = "PENDING";
        }
      } else if (["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)) {
        // Level 2 approval (HR)
        updateData.level2Status = "APPROVED";
        updateData.level2ApprovedAt = new Date();
        updateData.status = "APPROVED";
        updateData.balanceDeducted = true;
      }

      if (body.approverComments) {
        updateData.approverComments = body.approverComments;
      }

      // Update leave request
      const leaveRequest = await prisma.leaveRequest.update({
        where: { id, ...(companyId ? { employee: { companyId } } : {}) },
        data: updateData,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          leaveType: {
            select: {
              name: true,
              color: true,
            },
          },
        },
      });

      // Update leave balance if approved
      if (updateData.status === "APPROVED" && !existingLeave.balanceDeducted) {
        const currentYear = new Date().getFullYear();
        const leaveBalance = await prisma.leaveBalance.findFirst({
          where: {
            employeeId: existingLeave.employeeId,
            leaveTypeId: existingLeave.leaveTypeId,
            year: currentYear,
            ...(companyId ? { employee: { companyId } } : {}),
          },
        });

        if (leaveBalance) {
          await prisma.leaveBalance.update({
            where: { id: leaveBalance.id },
            data: {
              pending: { decrement: existingLeave.days },
              used: { increment: existingLeave.days },
            },
          });
        }

        // Mark deduction timestamp
        await prisma.leaveRequest.update({
          where: { id, ...(companyId ? { employee: { companyId } } : {}) },
          data: { deductedAt: new Date() },
        });
      }

      // Fire approval notification email (non-blocking — don't fail request if email fails)
      if (updateData.status === "APPROVED") {
        const emp = leaveRequest.employee;
        const emailPayload = generateLeaveStatusEmail(
          `${emp.firstName} ${emp.lastName}`,
          leaveRequest.leaveType.name,
          existingLeave.days,
          existingLeave.startDate.toLocaleDateString(),
          existingLeave.endDate.toLocaleDateString(),
          'APPROVED',
          body.approverComments ?? null,
        );
        sendEmail({ to: emp.email, subject: emailPayload.subject, html: emailPayload.html, text: emailPayload.text }).catch(() => {});
        createNotification({
          companyId,
          recipientId: leaveRequest.employee.id,
          type: 'success',
          title: 'Leave approved',
          message: `Your ${leaveRequest.leaveType.name} request (${existingLeave.days} day(s)) has been approved.`,
          href: '/hrms/leave/my',
        }).catch(() => {});
      }

      return NextResponse.json({
        message: "Leave request approved successfully",
        data: leaveRequest,
      });
    } else if (action === "reject") {
      // Check if user has permission to reject
      const canReject =
        ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role) ||
        (role === "MANAGER" &&
          existingLeave.level1ApproverId === currentEmployeeId);

      if (!canReject) {
        return NextResponse.json(
          { error: "Insufficient permissions to reject leave request" },
          { status: 403 },
        );
      }

      if (!body.approverComments) {
        return NextResponse.json(
          { error: "Rejection reason is required" },
          { status: 400 },
        );
      }

      updateData.status = "REJECTED";
      updateData.approverComments = body.approverComments;

      if (existingLeave.level1ApproverId === currentEmployeeId) {
        updateData.level1Status = "REJECTED";
        updateData.level1ApprovedAt = new Date();
      } else {
        updateData.level2Status = "REJECTED";
        updateData.level2ApprovedAt = new Date();
      }

      // Update leave request
      const leaveRequest = await prisma.leaveRequest.update({
        where: { id, ...(companyId ? { employee: { companyId } } : {}) },
        data: updateData,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          leaveType: {
            select: {
              name: true,
              color: true,
            },
          },
        },
      });

      // Restore leave balance
      const currentYear = new Date().getFullYear();
      const leaveBalance = await prisma.leaveBalance.findFirst({
        where: {
          employeeId: existingLeave.employeeId,
          leaveTypeId: existingLeave.leaveTypeId,
          year: currentYear,
          ...(companyId ? { employee: { companyId } } : {}),
        },
      });

      if (leaveBalance) {
        await prisma.leaveBalance.update({
          where: { id: leaveBalance.id },
          data: {
            pending: { decrement: existingLeave.days },
            available: { increment: existingLeave.days },
          },
        });
      }

      // Fire rejection notification email
      const rejEmp = leaveRequest.employee;
      const rejEmailPayload = generateLeaveStatusEmail(
        `${rejEmp.firstName} ${rejEmp.lastName}`,
        leaveRequest.leaveType.name,
        existingLeave.days,
        existingLeave.startDate.toLocaleDateString(),
        existingLeave.endDate.toLocaleDateString(),
        'REJECTED',
        body.approverComments,
      );
      sendEmail({ to: rejEmp.email, subject: rejEmailPayload.subject, html: rejEmailPayload.html, text: rejEmailPayload.text }).catch(() => {});
      createNotification({
        companyId,
        recipientId: leaveRequest.employee.id,
        type: 'warning',
        title: 'Leave rejected',
        message: `Your ${leaveRequest.leaveType.name} request (${existingLeave.days} day(s)) was rejected. Reason: ${body.approverComments}`,
        href: '/hrms/leave/my',
      }).catch(() => {});

      return NextResponse.json({
        message: "Leave request rejected successfully",
        data: leaveRequest,
      });
    } else if (action === "cancel" || action === "withdraw") {
      // Only employee can cancel/withdraw their own request
      if (
        existingLeave.employeeId !== currentEmployeeId &&
        !["SUPER_ADMIN", "HR_ADMIN"].includes(role)
      ) {
        return NextResponse.json(
          { error: "You can only cancel your own leave requests" },
          { status: 403 },
        );
      }

      // Can only cancel/withdraw if pending or approved (not yet started)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (
        existingLeave.startDate < today &&
        existingLeave.status === "APPROVED"
      ) {
        return NextResponse.json(
          { error: "Cannot cancel leave that has already started" },
          { status: 400 },
        );
      }

      const newStatus = action === "cancel" ? "CANCELLED" : "WITHDRAWN";

      updateData.status = newStatus;

      // Update leave request
      const leaveRequest = await prisma.leaveRequest.update({
        where: { id, ...(companyId ? { employee: { companyId } } : {}) },
        data: updateData,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          leaveType: {
            select: {
              name: true,
              color: true,
            },
          },
        },
      });

      // Restore leave balance
      const currentYear = new Date().getFullYear();
      const leaveBalance = await prisma.leaveBalance.findFirst({
        where: {
          employeeId: existingLeave.employeeId,
          leaveTypeId: existingLeave.leaveTypeId,
          year: currentYear,
          ...(companyId ? { employee: { companyId } } : {}),
        },
      });

      if (leaveBalance) {
        if (existingLeave.balanceDeducted) {
          // Restore from used
          await prisma.leaveBalance.update({
            where: { id: leaveBalance.id },
            data: {
              used: { decrement: existingLeave.days },
              available: { increment: existingLeave.days },
            },
          });
        } else {
          // Restore from pending
          await prisma.leaveBalance.update({
            where: { id: leaveBalance.id },
            data: {
              pending: { decrement: existingLeave.days },
              available: { increment: existingLeave.days },
            },
          });
        }
      }

      return NextResponse.json({
        message: `Leave request ${action}led successfully`,
        data: leaveRequest,
      });
    } else if (action === "update") {
      // Only allow updates if status is DRAFT or PENDING
      if (!["DRAFT", "PENDING"].includes(existingLeave.status)) {
        return NextResponse.json(
          { error: "Cannot update leave request that is already processed" },
          { status: 400 },
        );
      }

      // Only employee or HR can update
      if (
        existingLeave.employeeId !== currentEmployeeId &&
        !["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)
      ) {
        return NextResponse.json(
          { error: "You can only update your own leave requests" },
          { status: 403 },
        );
      }

      // Update basic fields
      if (body.startDate !== undefined)
        updateData.startDate = new Date(body.startDate);
      if (body.endDate !== undefined)
        updateData.endDate = new Date(body.endDate);
      if (body.durationType !== undefined)
        updateData.durationType = body.durationType;
      if (body.days !== undefined) {
        // Check if new days are within balance
        const currentYear = new Date().getFullYear();
        const leaveBalance = await prisma.leaveBalance.findFirst({
          where: {
            employeeId: existingLeave.employeeId,
            leaveTypeId: existingLeave.leaveTypeId,
            year: currentYear,
            ...(companyId ? { employee: { companyId } } : {}),
          },
        });

        if (leaveBalance) {
          const difference = parseFloat(body.days) - existingLeave.days;
          if (leaveBalance.available < difference) {
            return NextResponse.json(
              {
                error: `Insufficient leave balance. Available: ${leaveBalance.available} days`,
              },
              { status: 400 },
            );
          }
        }

        updateData.days = parseFloat(body.days);
      }
      if (body.reason !== undefined) updateData.reason = body.reason;
      if (body.contactNumber !== undefined)
        updateData.contactNumber = body.contactNumber;
      if (body.attachmentUrl !== undefined)
        updateData.attachmentUrl = body.attachmentUrl;

      const leaveRequest = await prisma.leaveRequest.update({
        where: { id, ...(companyId ? { employee: { companyId } } : {}) },
        data: updateData,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          leaveType: {
            select: {
              name: true,
              color: true,
            },
          },
        },
      });

      // Update leave balance if days changed
      if (body.days !== undefined) {
        const currentYear = new Date().getFullYear();
        const leaveBalance = await prisma.leaveBalance.findFirst({
          where: {
            employeeId: existingLeave.employeeId,
            leaveTypeId: existingLeave.leaveTypeId,
            year: currentYear,
            ...(companyId ? { employee: { companyId } } : {}),
          },
        });

        if (leaveBalance) {
          const difference = parseFloat(body.days) - existingLeave.days;
          await prisma.leaveBalance.update({
            where: { id: leaveBalance.id },
            data: {
              pending: { increment: difference },
              available: { decrement: difference },
            },
          });
        }
      }

      return NextResponse.json({
        message: "Leave request updated successfully",
        data: leaveRequest,
      });
    } else {
      return NextResponse.json(
        {
          error:
            "Invalid action. Use: approve, reject, cancel, withdraw, or update",
        },
        { status: 400 },
      );
    }
  } catch (error) {
    console.error("Update Leave Request API Error:", error);
    return NextResponse.json(
      { error: "Failed to update leave request" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/leave/[id] - Delete leave request
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Leave request ID is required" },
        { status: 400 },
      );
    }

    const existingLeave = await prisma.leaveRequest.findFirst({
      where: { id, employee: { companyId } },
    });

    if (!existingLeave) {
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 },
      );
    }

    // Check permissions - only HR admin or the employee (if draft) can delete
    if (role !== "SUPER_ADMIN" && role !== "HR_ADMIN") {
      if (existingLeave.employeeId !== currentEmployeeId) {
        return NextResponse.json(
          { error: "You can only delete your own leave requests" },
          { status: 403 },
        );
      }

      if (existingLeave.status !== "DRAFT") {
        return NextResponse.json(
          {
            error: "Can only delete draft leave requests. Use cancel instead.",
          },
          { status: 400 },
        );
      }
    }

    // Restore leave balance before deleting
    const currentYear = new Date().getFullYear();
    const leaveBalance = await prisma.leaveBalance.findFirst({
      where: {
        employeeId: existingLeave.employeeId,
        leaveTypeId: existingLeave.leaveTypeId,
        year: currentYear,
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    if (leaveBalance) {
      if (existingLeave.balanceDeducted) {
        // Restore from used
        await prisma.leaveBalance.update({
          where: { id: leaveBalance.id },
          data: {
            used: { decrement: existingLeave.days },
            available: { increment: existingLeave.days },
          },
        });
      } else if (existingLeave.status === "PENDING") {
        // Restore from pending
        await prisma.leaveBalance.update({
          where: { id: leaveBalance.id },
          data: {
            pending: { decrement: existingLeave.days },
            available: { increment: existingLeave.days },
          },
        });
      }
    }

    // Delete leave request
    await prisma.leaveRequest.delete({
      where: { id, ...(companyId ? { employee: { companyId } } : {}) },
    });

    return NextResponse.json({
      message: "Leave request deleted successfully",
    });
  } catch (error) {
    console.error("Delete Leave Request API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete leave request" },
      { status: 500 },
    );
  }
}
