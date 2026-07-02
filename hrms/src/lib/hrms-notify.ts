/**
 * hrms-notify.ts — Server-side helper to create in-app Notification records.
 * Call fire-and-forget from API route handlers (no await needed).
 */
import { prisma } from '@/lib/prisma';

export type NotifType = 'info' | 'success' | 'warning';

export interface CreateNotifInput {
  companyId:   string;
  recipientId: string;   // Employee.id
  type?:       NotifType;
  title:       string;
  message:     string;
  href?:       string;
}

/** Creates a Notification row. Always fire-and-forget from routes. */
export async function createNotification(input: CreateNotifInput) {
  try {
    await prisma.notification.create({
      data: {
        companyId:   input.companyId,
        recipientId: input.recipientId,
        type:        input.type ?? 'info',
        title:       input.title,
        message:     input.message,
        href:        input.href,
      },
    });
  } catch {
    /* swallow — notifications are non-critical */
  }
}

/** Bulk-create notifications for multiple recipients. */
export async function notifyMany(inputs: CreateNotifInput[]) {
  if (!inputs.length) return;
  try {
    await prisma.notification.createMany({
      data: inputs.map(i => ({
        companyId:   i.companyId,
        recipientId: i.recipientId,
        type:        i.type ?? 'info',
        title:       i.title,
        message:     i.message,
        href:        i.href,
      })),
    });
  } catch {
    /* swallow */
  }
}
