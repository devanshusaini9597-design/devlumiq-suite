import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/with-permission';
import { getAIEngineStatus } from '@/lib/ai';
import { isModuleEnabled } from '@/lib/tenant-modules';

export const GET = withAuth(async (_req, _ctx, session) => {
  const moduleEnabled = session.organizationId
    ? await isModuleEnabled(session.organizationId, 'PREMIUM_AI')
    : true;
  const engine = await getAIEngineStatus(session.organizationId);
  const sourceLabel =
    engine.source === 'vault'
      ? 'organisation BYOK vault'
      : engine.source === 'integration_config'
        ? 'organisation integration'
        : engine.source === 'env'
          ? 'platform environment'
          : null;

  const aiOn = engine.enabled && moduleEnabled;
  return NextResponse.json({
    enabled: aiOn,
    moduleEnabled,
    model: aiOn ? engine.model : null,
    source: engine.source,
    sourceLabel,
    settingsPath: '/dashboard/settings/api-keys',
    features: {
      resumeParsing: { available: moduleEnabled, method: aiOn ? 'ai' : 'rule-based' },
      candidateRanking: { available: moduleEnabled, method: aiOn ? 'ai' : 'rule-based' },
      candidateScreening: { available: moduleEnabled, method: aiOn ? 'ai' : 'rule-based' },
      jobDescriptionGenerator: { available: moduleEnabled, method: aiOn ? 'ai' : 'template' },
      emailDrafting: { available: moduleEnabled, method: aiOn ? 'ai' : 'template' },
    },
    message: !moduleEnabled
      ? 'Premium AI has been disabled for your organization by the platform administrator.'
      : engine.enabled
        ? `AI extraction active · ${engine.model} · ${sourceLabel}`
        : 'Rules-only mode. Add an OpenAI key in Settings → API Keys (BYOK) to parse designed and scanned resumes with AI.',
  });
});
