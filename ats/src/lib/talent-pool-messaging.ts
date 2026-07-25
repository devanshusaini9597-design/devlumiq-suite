/**
 * Re-exports inbox helpers used by talent-pool campaigns.
 * Full multi-channel messaging lives in `@/lib/messaging`.
 */
export {
  findOrCreateCandidateThread,
  appendOutboundMessage,
  appendOutboundEmailMessage,
} from '@/lib/messaging';
