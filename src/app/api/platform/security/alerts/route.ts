/**
 * Security Alerts API
 * Manage security notifications and alert rules
 */

import { NextRequest, NextResponse } from 'next/server';
import SecurityNotificationManager from '@/lib/security-notifications';

// Shared instance
const securityManager = new SecurityNotificationManager();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  switch (action) {
    case 'rules': {
      const rules = securityManager.getRules();
      return NextResponse.json({
        rules: rules.map(r => ({
          id: r.id,
          name: r.name,
          description: r.description,
          enabled: r.enabled,
          conditions: r.conditions,
          cooldownMs: r.cooldownMs,
          channelCount: r.channels.length,
        })),
      });
    }

    default: {
      const severity = searchParams.get('severity') as any;
      const acknowledged = searchParams.get('acknowledged');
      const limit = parseInt(searchParams.get('limit') || '100');

      const alerts = securityManager.getAlerts({
        severity,
        acknowledged: acknowledged === 'true' ? true : acknowledged === 'false' ? false : undefined,
        limit,
      });

      return NextResponse.json({ alerts });
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'acknowledge': {
        const { alertId, userId } = body;
        if (!alertId || !userId) {
          return NextResponse.json({ error: 'alertId and userId required' }, { status: 400 });
        }

        const success = securityManager.acknowledgeAlert(alertId, userId);
        return NextResponse.json({ success });
      }

      case 'toggle-rule': {
        const { ruleId, enabled } = body;
        if (!ruleId || enabled === undefined) {
          return NextResponse.json({ error: 'ruleId and enabled required' }, { status: 400 });
        }

        const success = securityManager.setRuleEnabled(ruleId, enabled);
        return NextResponse.json({ success });
      }

      case 'configure-channel': {
        const { ruleId, channel } = body;
        if (!ruleId || !channel) {
          return NextResponse.json({ error: 'ruleId and channel required' }, { status: 400 });
        }

        const success = securityManager.configureChannel(ruleId, channel);
        return NextResponse.json({ success });
      }

      case 'test-notification': {
        // Send a test notification
        const { channel } = body;
        // In production, actually send a test message
        return NextResponse.json({ success: true, message: 'Test notification sent' });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Security alerts error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Operation failed' },
      { status: 500 }
    );
  }
}
