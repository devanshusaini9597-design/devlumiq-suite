import { cookies } from 'next/headers';

interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface SessionData {
  userId?: string;
  email?: string;
  name?: string;
  role?: string;
}

// Session Management - Cookie-based authentication with localStorage fallback
export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('ats_session')?.value;
    
    if (!sessionCookie) {
      return null;
    }

    let session: SessionData;
    try {
      session = JSON.parse(sessionCookie);
    } catch {
      return null;
    }

    if (!session?.userId) {
      return null;
    }

    // Return user data from session cookie
    return {
      id: session.userId,
      name: session.name || 'Demo User',
      email: session.email || 'employee@demo.devlumiq.com',
      role: session.role || 'ADMIN',
    };
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
}

export async function requireAuth(): Promise<SessionUser | null> {
  return getSession();
}

export async function requireRole(roles: string[]): Promise<SessionUser | null> {
  const user = await getSession();
  if (!user) return null;
  if (!roles.includes(user.role)) return null;
  return user;
}
