/**
 * LinkedIn Integration Client
 * Post jobs, import candidates, source profiles
 */

export interface LinkedInCredentials {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface LinkedInJob {
  title: string;
  description: string;
  location: {
    country: string;
    city?: string;
    remote?: boolean;
  };
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'TEMPORARY' | 'INTERNSHIP';
  experienceLevel: 'ENTRY_LEVEL' | 'ASSOCIATE' | 'MID_SENIOR' | 'DIRECTOR' | 'EXECUTIVE';
  companyId: string;
  skills?: string[];
  salary?: {
    min: number;
    max: number;
    currency: string;
  };
}

export interface LinkedInCandidate {
  linkedinId: string;
  firstName: string;
  lastName: string;
  email?: string;
  headline?: string;
  location?: string;
  profileUrl: string;
  profilePicture?: string;
  currentPosition?: {
    title: string;
    company: string;
  };
  skills?: string[];
}

export class LinkedInClient {
  private baseUrl = 'https://api.linkedin.com/v2';
  private credentials: LinkedInCredentials;

  constructor(credentials: LinkedInCredentials) {
    this.credentials = credentials;
  }

  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.credentials.accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`LinkedIn API error: ${response.status} - ${error.message || response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get current user profile
   */
  async getProfile(): Promise<{ id: string; firstName: string; lastName: string; email?: string }> {
    const profile = await this.request('/me?projection=(id,firstName,lastName)');
    
    // Get email separately
    const emailResponse = await this.request('/emailAddress?q=members&projection=(elements*(handle~))').catch(() => null);
    const email = emailResponse?.elements?.[0]?.['handle~']?.emailAddress;

    return {
      id: profile.id,
      firstName: profile.firstName?.localized?.en_US || profile.firstName?.localized?.[Object.keys(profile.firstName?.localized || {})[0]] || '',
      lastName: profile.lastName?.localized?.en_US || profile.lastName?.localized?.[Object.keys(profile.lastName?.localized || {})[0]] || '',
      email,
    };
  }

  /**
   * Get organization/company info
   */
  async getOrganization(organizationId: string): Promise<{ id: string; name: string; logoUrl?: string }> {
    const org = await this.request(`/organizations/${organizationId}`);
    return {
      id: org.id,
      name: org.localizedName,
      logoUrl: org.logoV2?.original,
    };
  }

  /**
   * Post a job to LinkedIn
   */
  async postJob(job: LinkedInJob): Promise<{ jobId: string; postUrl: string }> {
    // LinkedIn Jobs Posting API
    const payload = {
      author: `urn:li:organization:${job.companyId}`,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.jobs.JobPosting': {
          title: job.title,
          description: {
            text: job.description,
          },
          location: {
            country: job.location.country,
            city: job.location.city,
          },
          employmentStatus: job.employmentType,
          experienceLevel: job.experienceLevel,
          workplaceTypes: job.location.remote ? ['REMOTE'] : ['ON_SITE'],
          skills: job.skills?.map(skill => ({ skill: { name: skill } })),
          compensation: job.salary ? {
            baseSalary: {
              amount: {
                currencyCode: job.salary.currency,
                minAmount: job.salary.min,
                maxAmount: job.salary.max,
              },
            },
          } : undefined,
        },
      },
      visibility: {
        'com.linkedin.jobs.JobVisibility': 'PUBLIC',
      },
    };

    const response = await this.request('/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return {
      jobId: response.id,
      postUrl: `https://www.linkedin.com/jobs/view/${response.id}`,
    };
  }

  /**
   * Get job applications (Easy Apply)
   */
  async getJobApplications(jobId: string): Promise<LinkedInCandidate[]> {
    const response = await this.request(`/jobApplications?q=job&job=urn:li:job:${jobId}`);
    
    return (response.elements || []).map((app: any) => ({
      linkedinId: app.applicant,
      firstName: app.firstName,
      lastName: app.lastName,
      email: app.email,
      headline: app.headline,
      profileUrl: `https://www.linkedin.com/in/${app.publicProfileUrl}`,
    }));
  }

  /**
   * Search for candidates (Recruiter Lite)
   */
  async searchCandidates(query: {
    keywords?: string;
    location?: string;
    currentCompany?: string;
    skills?: string[];
    limit?: number;
  }): Promise<LinkedInCandidate[]> {
    const params = new URLSearchParams();
    if (query.keywords) params.set('keywords', query.keywords);
    if (query.location) params.set('location', query.location);
    params.set('count', String(query.limit || 25));

    const response = await this.request(`/people?${params.toString()}`);
    
    return (response.elements || []).map((person: any) => ({
      linkedinId: person.id,
      firstName: person.firstName?.localized?.en_US || '',
      lastName: person.lastName?.localized?.en_US || '',
      headline: person.headline,
      location: person.location?.name,
      profileUrl: `https://www.linkedin.com/in/${person.vanityName}`,
      profilePicture: person.profilePicture?.['displayImage~']?.elements?.[0]?.identifiers?.[0]?.identifier,
    }));
  }

  /**
   * Close/unpublish a job
   */
  async closeJob(jobId: string): Promise<void> {
    await this.request(`/jobs/${jobId}`, {
      method: 'POST',
      body: JSON.stringify({
        patch: {
          $set: {
            lifecycleState: 'CLOSED',
          },
        },
      }),
    });
  }
}

export default LinkedInClient;
