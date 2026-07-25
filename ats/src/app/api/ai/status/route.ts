import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/with-permission';
import { isAIEnabledForOrg } from '@/lib/ai';

// GET /api/ai/status — Check if AI features are enabled (org BYOK or host env)
export const GET = withAuth(async (_req, _ctx, session) => {
  const enabled = await isAIEnabledForOrg(session.organizationId);
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  return NextResponse.json({
    enabled,
    model: enabled ? model : null,
    features: {
      resumeParsing: { available: true, method: enabled ? 'ai' : 'rule-based' },
      candidateRanking: { available: true, method: enabled ? 'ai' : 'rule-based' },
      candidateScreening: { available: true, method: enabled ? 'ai' : 'rule-based' },
      jobDescriptionGenerator: { available: true, method: enabled ? 'ai' : 'template' },
      emailDrafting: { available: true, method: enabled ? 'ai' : 'template' },
    },
    message: enabled
      ? `AI features active using ${model}`
      : 'AI features available with rule-based fallbacks. Add an OpenAI key under Settings → API Keys (BYOK) or set OPENAI_API_KEY.',
  });
});
