import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth, withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import { allowIntegrationStubs } from '@/lib/integration-stubs';
import { resolveOrgCredential, revealSecret } from '@/lib/org-credentials';
import { assertModuleEnabled } from '@/lib/tenant-modules';
import { isSafeOutboundUrl } from '@/lib/safe-outbound-url';

// DocuSign Integration API — host env OR per-org BYOK (Settings → Integrations → DocuSign)
const DOCUSIGN_BASE_URL = process.env.DOCUSIGN_BASE_URL || 'https://demo.docusign.net/restapi/v2.1';
const DOCUSIGN_ACCOUNT_ID = process.env.DOCUSIGN_ACCOUNT_ID || '';

// POST /api/esignature/send - Send document for signature
export const POST = withOrgPermission('USE_ESIGNATURE', async (request: NextRequest, _ctx, session) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ESIGNATURE');
    if (moduleGate) return moduleGate;
    const { 
      candidateId, 
      offerLetterId, 
      templateId, 
      emailSubject, 
      emailBody,
      documents,
      recipients 
    } = await request.json();

    const ownership = await assertCandidateInOrg(candidateId, session.organizationId);
    if (!ownership.ok) return ownership.response;

    // Get candidate details (org already verified)
    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, organizationId: session.organizationId! },
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    // Create eSignature record
    const eSignature = await prisma.eSignatureRequest.create({
      data: {
        candidateId,
        offerLetterId,
        provider: 'DOCUSIGN',
        status: 'sent',
        documentUrl: documents[0]?.url || '',
        sentAt: new Date(),
        metadata: {
          templateId,
          emailSubject,
          emailBody,
          recipients,
        },
      },
    });

    // ── DocuSign API Integration ─────────────────────────────────────────────
    // When DOCUSIGN_CLIENT_ID, DOCUSIGN_CLIENT_SECRET, and DOCUSIGN_ACCOUNT_ID
    // are set in .env, envelopes are sent via the real DocuSign REST API.
    // Without those vars, a placeholder external ID is stored so the workflow
    // (create → track → complete) functions end-to-end in demo/staging mode.
    let externalId: string;
    let signUrl: string | null = null;

    const orgCred = await resolveOrgCredential(session.organizationId, 'docusign', {
      requireEnabled: true,
    });
    const orgMeta = (orgCred?.metadata || {}) as {
      clientId?: string;
      accountId?: string;
      baseUrl?: string;
      authServer?: string;
    };
    const clientId = orgMeta.clientId || process.env.DOCUSIGN_CLIENT_ID || '';
    const clientSecret = orgCred?.secret || process.env.DOCUSIGN_CLIENT_SECRET || '';
    const accountId = orgMeta.accountId || DOCUSIGN_ACCOUNT_ID;
    const baseUrl = orgMeta.baseUrl || DOCUSIGN_BASE_URL;
    const authServer =
      orgMeta.authServer || process.env.DOCUSIGN_AUTH_SERVER || 'https://account-d.docusign.com';

    const docusignConfigured = !!(clientId && clientSecret && accountId);

    if (docusignConfigured) {
      const result = await sendToDocuSign({
        templateId,
        emailSubject: emailSubject || `Please sign your offer letter — ${candidate.name}`,
        emailBody: emailBody || 'Please review and sign the attached offer letter.',
        recipients: [{ email: candidate.email, name: candidate.name, role: 'signer' }],
        documents,
        clientId,
        clientSecret,
        accountId,
        baseUrl,
        authServer,
        organizationId: session.organizationId!,
      });
      externalId = result.envelopeId;
      signUrl = result.signingUrl || null;
    } else if (allowIntegrationStubs()) {
      externalId = `stub-${Date.now()}`;
    } else {
      await prisma.eSignatureRequest.update({
        where: { id: eSignature.id },
        data: { status: 'failed' as any },
      });
      return NextResponse.json(
        {
          error:
            'DocuSign is not configured. Add credentials in Settings → Integrations → DocuSign, or set DOCUSIGN_CLIENT_ID / DOCUSIGN_CLIENT_SECRET / DOCUSIGN_ACCOUNT_ID.',
        },
        { status: 503 },
      );
    }

    await prisma.eSignatureRequest.update({
      where: { id: eSignature.id },
      data: { 
        externalId,
        signUrl,
      },
    });

    return NextResponse.json({
      success: true,
      eSignatureId: eSignature.id,
      externalId,
      signUrl,
      message: docusignConfigured
        ? 'Signature request sent via DocuSign'
        : 'Signature request created (stub mode — DocuSign not configured)',
      _stub: !docusignConfigured,
    });
  } catch (error) {
    console.error('Error sending eSignature:', error);
    return NextResponse.json({ error: 'Failed to send signature request' }, { status: 500 });
  }
});


// GET /api/esignature/status - Check signature status
export const GET = withAuth(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');

    const requests = await prisma.eSignatureRequest.findMany({
      where: candidateId ? { candidateId } : {},
      include: {
        candidate: {
          select: { name: true, email: true },
        },
      },
      orderBy: { sentAt: 'desc' },
    });


    return NextResponse.json(requests);
  } catch (error) {
    console.error('Error fetching eSignatures:', error);
    return NextResponse.json([], { status: 500 });
  }
});

// PATCH /api/esignature - DocuSign event handler (resend, webhook events)
export const PATCH = withOrgPermission('USE_ESIGNATURE', async (request: NextRequest) => {
  try {
    const payload = await request.json();
    
    // Handle DocuSign Connect webhook events
    const { event, data } = payload;
    
    if (event === 'resend') {
      await prisma.eSignatureRequest.update({
        where: { id: data.id },
        data: { status: 'sent', sentAt: new Date() },
      });
      return NextResponse.json({ received: true, status: 'resent' });
    } else if (event === 'envelope-completed') {
      // Update signature as completed
      await prisma.eSignatureRequest.updateMany({
        where: { externalId: data.envelopeId },
        data: {
          status: 'completed',
          completedAt: new Date(),
          signedDocumentUrl: data.certificateUrl,
        },
      });
    } else if (event === 'envelope-declined') {
      await prisma.eSignatureRequest.updateMany({
        where: { externalId: data.envelopeId },
        data: {
          status: 'declined',
          metadata: { declineReason: data.declinedReason },
        },
      });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Error handling webhook:', error);
    return NextResponse.json({ error: 'Webhook failed' }, { status: 500 });
  }
});

// ── DocuSign REST API Integration ─────────────────────────────────────────────
// Uses the DocuSign eSignature REST API v2.1 directly (no SDK required).
// Requires in .env:
//   DOCUSIGN_CLIENT_ID        — your Integration Key
//   DOCUSIGN_CLIENT_SECRET    — your secret key
//   DOCUSIGN_ACCOUNT_ID       — your DocuSign account UUID
//   DOCUSIGN_AUTH_SERVER      — https://account.docusign.com (production)
//                               https://account-d.docusign.com (sandbox)
//   DOCUSIGN_BASE_URL         — https://na4.docusign.net/restapi/v2.1 (prod)
//                               https://demo.docusign.net/restapi/v2.1 (sandbox)
//   DOCUSIGN_REDIRECT_URI     — your OAuth callback URL (already wired)
//
// To get credentials: https://developers.docusign.com/platform/auth/
//
// This implementation uses JWT Grant authentication for server-to-server calls.
// If you prefer Authorization Code Grant, swap getDocuSignAccessToken() for
// the stored token from the OAuth callback at /api/auth/docusign/callback.

const _tokenCacheByKey = new Map<string, { token: string; expiresAt: number }>();

async function getDocuSignAccessToken(opts: {
  clientId: string;
  clientSecret: string;
  authServer: string;
  organizationId?: string;
}): Promise<string> {
  const cacheKey = `${opts.organizationId || 'host'}:${opts.clientId}`;
  const cached = _tokenCacheByKey.get(cacheKey);
  if (cached && cached.expiresAt > Date.now() + 5 * 60 * 1000) {
    return cached.token;
  }

  // Prefer org IntegrationConfig OAuth token when a refresh token is also stored
  // (BYOK client-secret path stores only accessToken = client secret, no refreshToken)
  if (opts.organizationId) {
    const cfg = await prisma.integrationConfig.findUnique({
      where: {
        organizationId_provider: {
          organizationId: opts.organizationId,
          provider: 'docusign',
        },
      },
    });
    const stored = revealSecret(cfg?.accessToken);
    if (stored && cfg?.refreshToken) {
      _tokenCacheByKey.set(cacheKey, {
        token: stored,
        expiresAt: Date.now() + 50 * 60 * 1000,
      });
      return stored;
    }
  }

  // Legacy user-scoped Integration table
  const storedAuth = await prisma.integration.findFirst({
    where: {
      provider: 'DOCUSIGN',
      isActive: true,
      expiresAt: { gt: new Date(Date.now() + 5 * 60 * 1000) },
    },
    orderBy: { createdAt: 'desc' },
  }).catch(() => null);

  if (storedAuth?.accessToken) {
    _tokenCacheByKey.set(cacheKey, {
      token: storedAuth.accessToken,
      expiresAt: storedAuth.expiresAt?.getTime() ?? Date.now() + 3600 * 1000,
    });
    return storedAuth.accessToken;
  }

  const credentials = Buffer.from(`${opts.clientId}:${opts.clientSecret}`).toString('base64');
  const tokenRes = await fetch(`${opts.authServer}/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=signature%20impersonation',
  });

  if (!tokenRes.ok) {
    const err = await tokenRes.text();
    throw new Error(`DocuSign token request failed: ${err}`);
  }

  const tokenData = await tokenRes.json();
  _tokenCacheByKey.set(cacheKey, {
    token: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in - 60) * 1000,
  });
  return tokenData.access_token;
}

async function sendToDocuSign(params: {
  templateId?: string;
  emailSubject?: string;
  emailBody?: string;
  recipients: { email: string; name: string; role: string }[];
  documents?: Array<{ name?: string; url?: string; base64?: string; fileExtension?: string }>;
  clientId: string;
  clientSecret: string;
  accountId: string;
  baseUrl: string;
  authServer: string;
  organizationId?: string;
}): Promise<{ envelopeId: string; signingUrl: string | null }> {
  const accessToken = await getDocuSignAccessToken({
    clientId: params.clientId,
    clientSecret: params.clientSecret,
    authServer: params.authServer,
    organizationId: params.organizationId,
  });
  const accountId = params.accountId;
  const baseUrl = params.baseUrl;

  // Build the envelope definition
  // DocuSign supports two flows: template-based or document-based.
  // If templateId is provided, we use the template. Otherwise we embed the document.
  let envelopeDefinition: Record<string, unknown>;

  if (params.templateId) {
    // ── Template-based envelope ──────────────────────────────────────────────
    envelopeDefinition = {
      status: 'sent',
      emailSubject: params.emailSubject,
      emailBlurb: params.emailBody,
      templateId: params.templateId,
      templateRoles: params.recipients.map((r, idx) => ({
        email: r.email,
        name: r.name,
        roleName: r.role || 'signer',
        routingOrder: idx + 1,
        clientUserId: r.email, // enables embedded signing
      })),
    };
  } else {
    // ── Document-based envelope ──────────────────────────────────────────────
    const docsPayload = await Promise.all(
      (params.documents ?? []).map(async (doc, idx) => {
        let documentBase64 = doc.base64;

        // If a URL is provided instead of base64, fetch the document (SSRF-safe).
        if (!documentBase64 && doc.url) {
          const { assertSafeOutboundUrl } = await import('@/lib/safe-outbound-url');
          const safe = await assertSafeOutboundUrl(String(doc.url));
          if (!safe.ok) {
            throw new Error(`Unsafe document URL blocked: ${safe.error}`);
          }
          const { fetchSafeOutbound } = await import('@/lib/safe-outbound-url');
          const docRes = await fetchSafeOutbound(safe.url.toString());
          const buffer = await docRes.arrayBuffer();
          documentBase64 = Buffer.from(buffer).toString('base64');
        }

        return {
          documentBase64: documentBase64 || '',
          name: doc.name || `Document ${idx + 1}`,
          fileExtension: doc.fileExtension || 'pdf',
          documentId: String(idx + 1),
        };
      })
    );

    envelopeDefinition = {
      status: 'sent',
      emailSubject: params.emailSubject,
      emailBlurb: params.emailBody,
      documents: docsPayload,
      recipients: {
        signers: params.recipients.map((r, idx) => ({
          email: r.email,
          name: r.name,
          recipientId: String(idx + 1),
          routingOrder: idx + 1,
          clientUserId: r.email, // enables embedded signing URL
          tabs: {
            // Auto-place a signature tab at the end of the document
            signHereTabs: [
              {
                documentId: '1',
                pageNumber: '1',
                anchorString: '/sig1/',
                anchorIgnoreIfNotPresent: 'true',
                anchorXOffset: '20',
                anchorYOffset: '-30',
              },
            ],
          },
        })),
      },
    };
  }

  // Create the envelope
  const createRes = await fetch(`${baseUrl}/accounts/${accountId}/envelopes`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(envelopeDefinition),
  });

  if (!createRes.ok) {
    const errBody = await createRes.text();
    throw new Error(`DocuSign envelope creation failed (${createRes.status}): ${errBody}`);
  }

  const { envelopeId } = await createRes.json();

  // Generate an embedded signing URL for the first recipient (optional)
  let signingUrl: string | null = null;
  if (params.recipients.length > 0) {
    const signer = params.recipients[0];
    try {
      const viewRes = await fetch(
        `${baseUrl}/accounts/${accountId}/envelopes/${envelopeId}/views/recipient`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            authenticationMethod: 'none',
            clientUserId: signer.email,
            email: signer.email,
            userName: signer.name,
            returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/esignature?signed=1`,
          }),
        }
      );
      if (viewRes.ok) {
        const viewData = await viewRes.json();
        signingUrl = viewData.url ?? null;
      }
    } catch {
      // Embedded signing URL is optional — swallow errors
    }
  }

  return { envelopeId, signingUrl };
}
