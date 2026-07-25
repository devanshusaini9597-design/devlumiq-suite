# DPA & SLA Templates (Legal Placeholders)

**Disclaimer:** These outlines are operational templates for product/ops teams. They are **not legal advice**. Have qualified counsel review and adapt before using with customers.

---

## 1. Data Processing Agreement (DPA) — outline

### Parties

- **Controller:** Customer (the organization using DevLumiq ATS/HRMS).
- **Processor:** Vendor / deployer of DevLumiq Suite (self-hosted buyer or SaaS operator).

### Subject matter & duration

- Processing of HR/recruiting personal data for the term of the subscription or self-host license, plus a defined retention/deletion window after termination.

### Nature & purpose of processing

- Candidate, employee, and user account data processed to provide ATS/HRMS features (applications, payroll, documents, communications).

### Categories of data subjects

- Job candidates, employees, contractors, HR users, interviewers.

### Categories of personal data

- Identity & contact data, employment/application data, documents (CVs, payslips), usage logs, optional background-check / e-sign metadata when integrations are enabled.

### Special categories

- Only if customer configures features that store such data; customer remains responsible for lawful basis.

### Processor obligations (checklist)

- [ ] Process only on documented instructions from Controller.
- [ ] Ensure confidentiality of persons authorized to process data.
- [ ] Implement appropriate technical and organizational measures (encryption in transit, access control, backups).
- [ ] Engage sub-processors only with notice / approval as agreed (hosting, email, payment, Checkr, DocuSign, etc.).
- [ ] Assist with data subject requests (access, deletion, export) within agreed timelines.
- [ ] Notify Controller of personal data breaches without undue delay (e.g. within 72 hours of awareness).
- [ ] Delete or return personal data after end of services, except where law requires retention.
- [ ] Make available information necessary to demonstrate compliance; allow audits as agreed.

### International transfers

- Document transfer mechanisms (SCCs, adequacy, etc.) when data leaves the Controller’s region.

### Annexes

- A: Description of processing  
- B: Security measures  
- C: Sub-processor list (update when integrations change)

---

## 2. Service Level Agreement (SLA) — outline

### Scope

- Applies to production SaaS instances of ATS and/or HRMS operated by the vendor. Self-hosted deployments typically exclude uptime SLA unless separately contracted.

### Availability target (example)

| Tier | Monthly uptime | Credit example |
|------|----------------|----------------|
| Standard | 99.5% | 5–10% of monthly fee |
| Business | 99.9% | 10–25% of monthly fee |

**Uptime calculation:**  
`(total minutes − downtime minutes) / total minutes`, excluding scheduled maintenance with advance notice (e.g. 48h) and force majeure.

### Support response (example)

| Severity | Description | First response |
|----------|-------------|----------------|
| P1 | Production down / data loss risk | 1 business hour |
| P2 | Major feature impaired | 4 business hours |
| P3 | Minor / workaround available | 1 business day |

### Exclusions

- Customer misconfiguration, third-party outages (DNS, IdP, job boards), beta features, free/demo tenants.

### Measurement

- External uptime monitors against `/api/health` (see [UPTIME_MONITORING.md](./UPTIME_MONITORING.md)).
- Customer may request monthly availability report.

### Remedies

- Service credits as sole remedy unless otherwise agreed; credits do not stack beyond 100% of the affected month’s fees.

---

## 3. Customer-facing short notice (optional footer)

> We process personal data as described in our Privacy Policy and, where applicable, a Data Processing Agreement. Production availability targets and support SLAs are defined in your Order Form / MSA.
