/**
 * Slack Integration Client
 * Send notifications, approval workflows, and updates
 */

export interface SlackCredentials {
  accessToken: string;
  botToken?: string;
  teamId?: string;
}

export interface SlackChannel {
  id: string;
  name: string;
  isPrivate: boolean;
  isMember: boolean;
}

export interface SlackUser {
  id: string;
  name: string;
  realName: string;
  email?: string;
  isAdmin: boolean;
  isBot: boolean;
}

export interface SlackMessage {
  channel: string;
  text: string;
  blocks?: SlackBlock[];
  attachments?: SlackAttachment[];
  threadTs?: string;
  mrkdwn?: boolean;
}

export interface SlackBlock {
  type: 'section' | 'divider' | 'actions' | 'context' | 'header' | 'image';
  text?: {
    type: 'plain_text' | 'mrkdwn';
    text: string;
    emoji?: boolean;
  };
  fields?: Array<{
    type: 'plain_text' | 'mrkdwn';
    text: string;
  }>;
  accessory?: SlackAccessory;
  elements?: SlackElement[];
  block_id?: string;
}

export interface SlackAccessory {
  type: 'button' | 'image' | 'overflow' | 'datepicker' | 'static_select';
  text?: { type: 'plain_text'; text: string; emoji?: boolean };
  action_id?: string;
  url?: string;
  value?: string;
  style?: 'primary' | 'danger';
  image_url?: string;
  alt_text?: string;
}

export interface SlackElement {
  type: 'button' | 'static_select' | 'overflow';
  text?: { type: 'plain_text'; text: string };
  action_id?: string;
  url?: string;
  value?: string;
  style?: 'primary' | 'danger';
}

export interface SlackAttachment {
  color?: string;
  fallback?: string;
  title?: string;
  title_link?: string;
  text?: string;
  fields?: Array<{
    title: string;
    value: string;
    short?: boolean;
  }>;
  footer?: string;
  ts?: number;
}

export class SlackClient {
  private baseUrl = 'https://slack.com/api';
  private credentials: SlackCredentials;

  constructor(credentials: SlackCredentials) {
    this.credentials = credentials;
  }

  private async request(method: string, body?: any): Promise<any> {
    const response = await fetch(`${this.baseUrl}/${method}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.credentials.botToken || this.credentials.accessToken}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();
    if (!data.ok) {
      throw new Error(`Slack API error: ${data.error}`);
    }
    return data;
  }

  /**
   * List channels
   */
  async listChannels(): Promise<SlackChannel[]> {
    const response = await this.request('conversations.list', {
      types: 'public_channel,private_channel',
    });
    return (response.channels || []).map((ch: any) => ({
      id: ch.id,
      name: ch.name,
      isPrivate: ch.is_private,
      isMember: ch.is_member,
    }));
  }

  /**
   * List users
   */
  async listUsers(): Promise<SlackUser[]> {
    const response = await this.request('users.list');
    return (response.members || []).map((user: any) => ({
      id: user.id,
      name: user.name,
      realName: user.real_name,
      email: user.profile?.email,
      isAdmin: user.is_admin,
      isBot: user.is_bot,
    }));
  }

  /**
   * Send a message
   */
  async sendMessage(message: SlackMessage): Promise<{ ts: string; channel: string }> {
    const response = await this.request('chat.postMessage', message);
    return { ts: response.ts, channel: response.channel };
  }

  /**
   * Send a notification about a new candidate
   */
  async notifyNewCandidate(opts: {
    channel: string;
    candidateName: string;
    jobTitle: string;
    jobUrl: string;
    candidateUrl: string;
    appliedAt: Date;
  }): Promise<{ ts: string }> {
    const message: SlackMessage = {
      channel: opts.channel,
      text: `New application from ${opts.candidateName} for ${opts.jobTitle}`,
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: '👤 New Candidate Application', emoji: true },
        },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*Candidate:*\n${opts.candidateName}` },
            { type: 'mrkdwn', text: `*Position:*\n${opts.jobTitle}` },
            { type: 'mrkdwn', text: `*Applied:*\n${opts.appliedAt.toLocaleDateString()}` },
          ],
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: 'View Candidate' },
              url: opts.candidateUrl,
              action_id: 'view_candidate',
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: 'View Job' },
              url: opts.jobUrl,
              action_id: 'view_job',
            },
          ],
        },
      ],
    };

    const response = await this.sendMessage(message);
    return { ts: response.ts };
  }

  /**
   * Send a hiring approval request
   */
  async sendApprovalRequest(opts: {
    channel: string;
    approverUserId: string;
    candidateName: string;
    jobTitle: string;
    salary: string;
    startDate: string;
    approvalUrl: string;
  }): Promise<{ ts: string }> {
    const message: SlackMessage = {
      channel: opts.channel,
      text: `Approval needed: Hire ${opts.candidateName} for ${opts.jobTitle}`,
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: '✅ Hiring Approval Request', emoji: true },
        },
        {
          type: 'section',
          text: { type: 'mrkdwn', text: `<@${opts.approverUserId}>, please review and approve the following hiring request:` },
        },
        { type: 'divider' },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*Candidate:*\n${opts.candidateName}` },
            { type: 'mrkdwn', text: `*Position:*\n${opts.jobTitle}` },
            { type: 'mrkdwn', text: `*Salary:*\n${opts.salary}` },
            { type: 'mrkdwn', text: `*Start Date:*\n${opts.startDate}` },
          ],
        },
        {
          type: 'actions',
          block_id: 'hiring_approval',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: 'Approve' },
              style: 'primary',
              action_id: 'approve_hire',
              value: opts.candidateName,
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: 'Reject' },
              style: 'danger',
              action_id: 'reject_hire',
              value: opts.candidateName,
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: 'View Details' },
              url: opts.approvalUrl,
              action_id: 'view_details',
            },
          ],
        },
      ],
    };

    const response = await this.sendMessage(message);
    return { ts: response.ts };
  }

  /**
   * Send a security alert
   */
  async sendSecurityAlert(opts: {
    channel: string;
    alertType: string;
    severity: 'info' | 'warning' | 'error' | 'critical';
    message: string;
    details?: Record<string, string>;
    timestamp: Date;
  }): Promise<{ ts: string }> {
    const severityEmoji = {
      info: 'ℹ️',
      warning: '⚠️',
      error: '🔴',
      critical: '🚨',
    };

    const severityColor = {
      info: '#36a64f',
      warning: '#ffcc00',
      error: '#ff6b6b',
      critical: '#dc3545',
    };

    const message: SlackMessage = {
      channel: opts.channel,
      text: `${severityEmoji[opts.severity]} Security Alert: ${opts.alertType}`,
      attachments: [
        {
          color: severityColor[opts.severity],
          fallback: opts.message,
          title: `${severityEmoji[opts.severity]} ${opts.alertType}`,
          text: opts.message,
          fields: opts.details ? Object.entries(opts.details).map(([title, value]) => ({
            title,
            value,
            short: true,
          })) : undefined,
          footer: 'DevLumiq Security',
          ts: Math.floor(opts.timestamp.getTime() / 1000),
        },
      ],
    };

    const response = await this.sendMessage(message);
    return { ts: response.ts };
  }

  /**
   * Send an interview reminder
   */
  async sendInterviewReminder(opts: {
    channel: string;
    interviewerUserId: string;
    candidateName: string;
    jobTitle: string;
    interviewTime: Date;
    meetingLink?: string;
  }): Promise<{ ts: string }> {
    const message: SlackMessage = {
      channel: opts.channel,
      text: `Reminder: Interview with ${opts.candidateName} in 15 minutes`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `🔔 <@${opts.interviewerUserId}> - Your interview starts soon!`,
          },
        },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*Candidate:*\n${opts.candidateName}` },
            { type: 'mrkdwn', text: `*Position:*\n${opts.jobTitle}` },
            { type: 'mrkdwn', text: `*Time:*\n${opts.interviewTime.toLocaleTimeString()}` },
          ],
        },
        ...(opts.meetingLink ? [{
          type: 'actions' as const,
          elements: [{
            type: 'button' as const,
            text: { type: 'plain_text' as const, text: 'Join Meeting' },
            url: opts.meetingLink,
            style: 'primary' as const,
            action_id: 'join_meeting',
          }],
        }] : []),
      ],
    };

    const response = await this.sendMessage(message);
    return { ts: response.ts };
  }

  /**
   * Update a message (for approval status updates)
   */
  async updateMessage(channel: string, ts: string, message: Omit<SlackMessage, 'channel'>): Promise<void> {
    await this.request('chat.update', {
      channel,
      ts,
      ...message,
    });
  }
}

export default SlackClient;
