# SOC 2 Compliance Documentation

## Overview

This document outlines the security controls and compliance measures implemented in the DevLumiq unified platform to support SOC 2 Type II certification.

---

## Trust Service Criteria

### 1. Security (Common Criteria)

#### CC1 - Control Environment

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC1.1 - COSO Framework | Security policies documented | `/docs/security-policy.md` |
| CC1.2 - Board Oversight | Quarterly security reviews | Meeting minutes |
| CC1.3 - Management Philosophy | Security-first development | Code review process |
| CC1.4 - HR Policies | Background checks, training | HR records |

#### CC2 - Communication and Information

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC2.1 - Internal Communication | Slack security channel | Channel history |
| CC2.2 - External Communication | Status page, incident reports | `/status` page |
| CC2.3 - Security Policies | Published and accessible | Policy documents |

#### CC3 - Risk Assessment

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC3.1 - Risk Identification | Annual risk assessment | Risk register |
| CC3.2 - Fraud Risk | Access controls, audit logs | Audit trail |
| CC3.3 - Change Management | Git-based deployments | Commit history |

#### CC4 - Monitoring Activities

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC4.1 - Ongoing Monitoring | Real-time audit logging | `src/lib/audit-logging.ts` |
| CC4.2 - Deficiency Evaluation | Automated security alerts | `src/lib/security-notifications.ts` |

#### CC5 - Control Activities

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC5.1 - Policies Enforced | Middleware enforcement | `src/middleware.ts` |
| CC5.2 - Technology Controls | Rate limiting, auth | API Gateway |
| CC5.3 - Policy Deployment | CI/CD with security checks | GitHub Actions |

#### CC6 - Logical and Physical Access

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC6.1 - Access Provisioning | RBAC system | `ats/src/lib/roles.ts` |
| CC6.2 - Access Removal | Tenant suspension | Super-admin panel |
| CC6.3 - Infrastructure Access | Vercel/cloud provider | Provider SOC 2 |
| CC6.4 - Data Access | Per-tenant isolation | Multi-tenant architecture |
| CC6.5 - Data Modification | Audit trail for changes | Audit logs |
| CC6.6 - System Access | SSO/SAML/OIDC | `src/lib/enterprise-sso.ts` |
| CC6.7 - Data Transmission | TLS 1.3 | SSL certificates |
| CC6.8 - Malicious Software | Dependency scanning | npm audit |

#### CC7 - System Operations

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC7.1 - Vulnerability Management | Regular updates | Dependabot |
| CC7.2 - Incident Detection | Security alerts | Alert system |
| CC7.3 - Security Incidents | Incident response plan | Documentation |
| CC7.4 - Recovery Testing | Backup restoration tests | Test records |

#### CC8 - Change Management

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC8.1 - Change Authorization | PR approval required | GitHub settings |

#### CC9 - Risk Mitigation

| Control | Implementation | Evidence |
|---------|----------------|----------|
| CC9.1 - Vendor Management | Provider SOC 2 reports | Vercel, Stripe SOC 2 |
| CC9.2 - Business Disruption | Multi-region capability | `src/lib/data-residency.ts` |

---

### 2. Availability

| Control | Implementation | Evidence |
|---------|----------------|----------|
| A1.1 - Capacity Planning | Auto-scaling on Vercel | Vercel configuration |
| A1.2 - Recovery Objectives | Daily backups | Backup scripts |
| A1.3 - Data Recovery | Point-in-time recovery | Database provider |

---

### 3. Processing Integrity

| Control | Implementation | Evidence |
|---------|----------------|----------|
| PI1.1 - Processing Accuracy | Input validation | `**/validation.ts` files |
| PI1.2 - Processing Completeness | Transaction logging | Audit logs |
| PI1.3 - Processing Timeliness | SLA monitoring | Status page |

---

### 4. Confidentiality

| Control | Implementation | Evidence |
|---------|----------------|----------|
| C1.1 - Data Classification | PII flagging in audit | Audit schema |
| C1.2 - Data Disposal | Retention policies | `audit-logging.ts` retention |

---

### 5. Privacy

| Control | Implementation | Evidence |
|---------|----------------|----------|
| P1.1 - Privacy Notice | Privacy policy page | `/privacy` route |
| P2.1 - Privacy Choices | Data export/delete | GDPR endpoints |
| P3.1 - Personal Data Collection | Consent tracking | User settings |
| P4.1 - Personal Data Use | Purpose limitation | Privacy policy |
| P5.1 - Personal Data Retention | Configurable retention | Data residency |
| P6.1 - Personal Data Disclosure | No third-party sale | Privacy policy |
| P7.1 - Data Quality | User self-service | Profile settings |
| P8.1 - Data Subject Requests | GDPR export/erase | API endpoints |

---

## Technical Security Controls

### Authentication & Authorization

```
┌─────────────────────────────────────────────────────────────┐
│                    Authentication Flow                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  User ──► Login Page ──► Auth API ──► Session Cookie        │
│                              │                              │
│                    ┌────────┴────────┐                      │
│                    │                 │                      │
│             Password Auth      SSO/SAML/OIDC                │
│                    │                 │                      │
│                    └────────┬────────┘                      │
│                             │                               │
│                    Platform Session                         │
│                             │                               │
│              ┌──────────────┼──────────────┐               │
│              │              │              │               │
│           Landing          ATS           HRMS              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Data Encryption

| Layer | Method |
|-------|--------|
| In Transit | TLS 1.3 |
| At Rest | AES-256 (database provider) |
| Secrets | Environment variables, encrypted |
| Passwords | bcrypt with salt |
| Sessions | Signed JWT / secure cookies |

### Audit Trail Schema

```typescript
interface AuditEntry {
  id: string;
  timestamp: Date;
  category: 'auth' | 'user' | 'data' | 'billing' | 'admin' | 'security' | 'integration' | 'system';
  action: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  result: 'success' | 'failure' | 'partial';
  actor: {
    type: 'user' | 'system' | 'api_key' | 'service';
    id: string;
    email?: string;
    ip?: string;
    userAgent?: string;
    tenantId?: string;
  };
  target?: {
    type: string;
    id: string;
    tenantId?: string;
  };
  tenantId?: string;
  app: 'landing' | 'ats' | 'hrms';
  metadata?: Record<string, unknown>;
  changes?: {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  };
  retentionDays: number;
  gdprRelevant: boolean;
  piiAccessed: boolean;
}
```

### Security Alert Rules

| Rule | Trigger | Action |
|------|---------|--------|
| Multiple Failed Logins | 5+ failures in 5 min | Email admin, lock account |
| Suspicious IP | New location login | Email user, log warning |
| Admin Action | Sensitive admin ops | Email all admins |
| Critical Security | Any critical event | Immediate notification |
| Data Export | Any data export | Email admin |
| Rate Limit | 3+ hits in 5 min | Email admin, temp block |

---

## Compliance Checklist

### Pre-Audit Preparation

- [ ] Security policies documented and approved
- [ ] Access reviews completed (quarterly)
- [ ] Vulnerability scan completed
- [ ] Penetration test completed
- [ ] Backup restoration tested
- [ ] Incident response plan updated
- [ ] Employee security training completed
- [ ] Vendor SOC 2 reports collected
- [ ] Change management logs reviewed
- [ ] Audit log retention verified

### Evidence Collection

| Evidence Type | Location | Frequency |
|--------------|----------|-----------|
| Access logs | Audit API | Continuous |
| Change logs | Git history | Continuous |
| Security alerts | Alert API | Continuous |
| Backup logs | Database provider | Daily |
| Scan results | CI/CD | Weekly |
| Policy reviews | Internal docs | Quarterly |
| Training records | HR system | Annual |

---

## Contact

For SOC 2 compliance inquiries:
- **Security Team**: security@devlumiq.com
- **Compliance Officer**: compliance@devlumiq.com

---

*Last Updated: 2024*
*Version: 1.0*
