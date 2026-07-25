/**
 * Demo Login API — returns redirect URLs to ATS/HRMS login with ?demo= role param.
 * Demo sessions are created by each app's real DB login (seeded demo users).
 */

import { NextRequest, NextResponse } from 'next/server';
import { clientAtsUrl, clientHrmsUrl } from '@/lib/platform-urls';

const ATS_DEMO_ROLES: Record<string, string> = {
  recruiter: 'RECRUITER',
  admin: 'ADMIN',
  hr_manager: 'HIRING_MANAGER',
  employee: 'VIEWER',
};

const HRMS_DEMO_ROLES: Record<string, string> = {
  recruiter: 'RECRUITER',
  admin: 'HR_ADMIN',
  hr_manager: 'HR_MANAGER',
  employee: 'EMPLOYEE',
};

const ATS_DEMO_EMAILS: Record<string, string> = {
  recruiter: 'recruiter@demo.devlumiq.com',
  admin: 'admin@demo.devlumiq.com',
  hr_manager: 'hiring@demo.devlumiq.com',
  employee: 'viewer@demo.devlumiq.com',
};

const HRMS_DEMO_EMAILS: Record<string, string> = {
  recruiter: 'recruiter@demo.devlumiq.com',
  admin: 'hradmin@demo.devlumiq.com',
  hr_manager: 'hrmanager@demo.devlumiq.com',
  employee: 'employee@demo.devlumiq.com',
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { role, app } = body;
    const demoRole = (role?.toLowerCase().replace(' ', '_') ?? 'recruiter') as string;

    const atsBase = clientAtsUrl();
    const hrmsBase = clientHrmsUrl();

    if (app === 'ats') {
      const atsRole = ATS_DEMO_ROLES[demoRole] ?? 'RECRUITER';
      const email = encodeURIComponent(ATS_DEMO_EMAILS[demoRole] ?? 'recruiter@demo.devlumiq.com');
      return NextResponse.json({
        success: true,
        redirectUrl: `${atsBase}/login?demo=${atsRole}&email=${email}`,
        message: 'Redirecting to ATS demo login.',
      });
    }

    if (app === 'hrms') {
      const hrmsRole = HRMS_DEMO_ROLES[demoRole] ?? 'HR_ADMIN';
      const email = encodeURIComponent(HRMS_DEMO_EMAILS[demoRole] ?? 'hradmin@demo.devlumiq.com');
      return NextResponse.json({
        success: true,
        redirectUrl: `${hrmsBase}/login?demo=${hrmsRole}&email=${email}`,
        message: 'Redirecting to HRMS demo login.',
      });
    }

    const atsRole = ATS_DEMO_ROLES[demoRole] ?? 'RECRUITER';
    const hrmsRole = HRMS_DEMO_ROLES[demoRole] ?? 'HR_ADMIN';
    const atsEmail = encodeURIComponent(ATS_DEMO_EMAILS[demoRole] ?? 'recruiter@demo.devlumiq.com');
    const hrmsEmail = encodeURIComponent(HRMS_DEMO_EMAILS[demoRole] ?? 'hradmin@demo.devlumiq.com');
    return NextResponse.json({
      success: true,
      redirectUrl: '/portal',
      atsUrl: `${atsBase}/login?demo=${atsRole}&email=${atsEmail}`,
      hrmsUrl: `${hrmsBase}/login?demo=${hrmsRole}&email=${hrmsEmail}`,
      message: 'Use atsUrl or hrmsUrl to start a DB-backed demo session.',
    });
  } catch (error) {
    console.error('Demo login error:', error);
    return NextResponse.json(
      { error: 'Failed to build demo redirect' },
      { status: 500 },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    availableRoles: [
      {
        id: 'recruiter',
        name: 'Recruiter',
        description: 'Post jobs, manage candidates, schedule interviews',
        apps: ['ATS'],
      },
      {
        id: 'hr_manager',
        name: 'HR Manager',
        description: 'Full access to HRMS, manage employees, payroll, leave',
        apps: ['HRMS'],
      },
      {
        id: 'admin',
        name: 'Admin',
        description: 'Full access to both ATS and HRMS',
        apps: ['ATS', 'HRMS'],
      },
      {
        id: 'employee',
        name: 'Employee',
        description: 'View payslips, apply for leave, update profile',
        apps: ['HRMS'],
      },
    ],
    features: [
      'No signup required',
      'Pre-loaded sample data (run seed on your database)',
      'Real database sessions scoped to demo org',
      'Read-only demo for safe preview',
    ],
    credentials: {
      password: 'Demo@1234',
      note: 'Use demo buttons on each app login page or ?demo=ROLE URL param.',
    },
  });
}
