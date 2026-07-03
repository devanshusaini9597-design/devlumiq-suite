// The full set of toggleable modules.
export const ALL_MODULES = [
  'PREMIUM_AI',         // AI scoring, resume parsing, smart search
  'BACKGROUND_CHECKS',  // Checkr integration
  'ESIGNATURE',         // DocuSign integration
  'ASSESSMENTS',        // Candidate assessment module
  'REFERRALS',          // Employee referral programme
  'ANALYTICS',          // Reports & analytics dashboard
  'JOB_BOARDS',         // Premium job board posting
  'WHATSAPP',           // WhatsApp messaging integration
] as const;

export type AtsModule = (typeof ALL_MODULES)[number];
