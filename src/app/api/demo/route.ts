/**
 * Demo Login API
 * Creates a temporary demo session for potential buyers to explore the platform
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SignJWT } from 'jose';

const DEMO_ACCOUNTS = {
  recruiter: {
    id: 'demo-recruiter-001',
    email: 'recruiter@demo.devlumiq.com',
    name: 'Sarah Johnson',
    role: 'RECRUITER',
    tenantId: 'demo-tenant-001',
    tenantName: 'Acme Corporation',
    avatar: '/avatars/sarah.jpg',
  },
  hr_manager: {
    id: 'demo-hr-001',
    email: 'hr@demo.devlumiq.com',
    name: 'Michael Chen',
    role: 'HR_MANAGER',
    tenantId: 'demo-tenant-001',
    tenantName: 'Acme Corporation',
    avatar: '/avatars/michael.jpg',
  },
  admin: {
    id: 'demo-admin-001',
    email: 'admin@demo.devlumiq.com',
    name: 'Emily Davis',
    role: 'ADMIN',
    tenantId: 'demo-tenant-001',
    tenantName: 'Acme Corporation',
    avatar: '/avatars/emily.jpg',
  },
  employee: {
    id: 'demo-employee-001',
    email: 'employee@demo.devlumiq.com',
    name: 'Alex Thompson',
    role: 'EMPLOYEE',
    tenantId: 'demo-tenant-001',
    tenantName: 'Acme Corporation',
    avatar: '/avatars/alex.jpg',
  },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { role, app } = body;

    // Validate role
    const demoRole = role?.toLowerCase().replace(' ', '_') as keyof typeof DEMO_ACCOUNTS;
    const demoUser = DEMO_ACCOUNTS[demoRole] || DEMO_ACCOUNTS.recruiter;

    // Create a demo session token (expires in 2 hours)
    const secret = new TextEncoder().encode(
      process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET || 'demo-secret-key-for-testing'
    );

    const token = await new SignJWT({
      sub: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
      role: demoUser.role,
      tenantId: demoUser.tenantId,
      tenantName: demoUser.tenantName,
      isDemo: true,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(secret);

    // Set the cookie
    const cookieStore = await cookies();
    const cookieDomain = process.env.SESSION_COOKIE_DOMAIN || undefined;
    
    cookieStore.set('platform_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 2 * 60 * 60, // 2 hours
      path: '/',
      domain: cookieDomain,
    });

    // Also set demo-specific cookies for ATS/HRMS
    cookieStore.set('demo_mode', 'true', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 2 * 60 * 60,
      path: '/',
      domain: cookieDomain,
    });

    // Determine redirect URL
    let redirectUrl = '/portal';
    if (app === 'ats') {
      redirectUrl = process.env.NEXT_PUBLIC_ATS_URL 
        ? `${process.env.NEXT_PUBLIC_ATS_URL}/dashboard`
        : '/portal';
    } else if (app === 'hrms') {
      redirectUrl = process.env.NEXT_PUBLIC_HRMS_URL
        ? `${process.env.NEXT_PUBLIC_HRMS_URL}/hrms/dashboard`
        : '/portal';
    }

    return NextResponse.json({
      success: true,
      user: {
        name: demoUser.name,
        email: demoUser.email,
        role: demoUser.role,
        tenantName: demoUser.tenantName,
      },
      redirectUrl,
      expiresIn: '2 hours',
      message: 'Demo session created. You have 2 hours to explore.',
    });
  } catch (error) {
    console.error('Demo login error:', error);
    return NextResponse.json(
      { error: 'Failed to create demo session' },
      { status: 500 }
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
      'Pre-loaded sample data',
      '2-hour demo session',
      'Full feature access',
    ],
  });
}
