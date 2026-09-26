import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/with-permission';
import { getAIEngineStatus } from '@/lib/ai';

export const GET = withAuth(async (_req, _ctx, session) => {
  const engine = await getAIEngineStatus(session.organizationId);
  const sourceLabel =
    engine.source === 'vault'
      ? 'organisation BYOK vault'
      : engine.source === 'integration_config'
        ? 'organisation integration'
        : engine.source === 'env'
          ? 'platform environment'
          : null;

  return NextResponse.json({
    enabled: engine.enabled,
    model: engine.enabled ? engine.model : null,
    source: engine.source,
    sourceLabel,
    settingsPath: '/dashboard/settings/api-keys',
    features: {
      resumeParsing: { available: true, method: engine.enabled ? 'ai' : 'rule-based' },
      candidateRanking: { available: true, method: engine.enabled ? 'ai' : 'rule-based' },
      candidateScreening: { available: true, method: engine.enabled ? 'ai' : 'rule-based' },
      jobDescriptionGenerator: { available: true, method: engine.enabled ? 'ai' : 'template' },
      emailDrafting: { available: true, method: engine.enabled ? 'ai' : 'template' },
    },
    message: engine.enabled
      ? `AI extraction active · ${engine.model} · ${sourceLabel}`
      : 'Rules-only mode. Add an OpenAI key in Settings → API Keys (BYOK) to parse designed and scanned resumes with AI.',
  });
});
