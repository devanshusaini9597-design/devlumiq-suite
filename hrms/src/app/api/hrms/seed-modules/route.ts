/**
 * GET /api/hrms/seed-modules?secret=<SEED_SECRET>
 *
 * Seeds all 6 new Phase-10 modules with realistic Indian corporate demo data.
 * Idempotent — skips records that already exist.
 * Modules: BenefitPlan, Survey+Questions, InternalJobPosting, CompensationReview,
 *          DocumentTemplate, Holiday (calendar events), Announcement, HelpTicket
 *
 * SECURITY: see seed-demo/route.ts — same disable/guard pattern applies.
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { PRODUCT_NAME } from '@/lib/product';

const SEED_SECRET = process.env.SEED_SECRET ?? '';

function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function subDays(d: Date, n: number) { return addDays(d, -n); }
function rnd(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }

export async function GET(request: Request) {
  if (!SEED_SECRET) return NextResponse.json({ error: 'Seed endpoint disabled' }, { status: 404 });
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    return NextResponse.json({ error: 'Seed endpoint disabled' }, { status: 404 });
  }
  const { searchParams } = new URL(request.url);
  if (searchParams.get('secret') !== SEED_SECRET) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const auth = await requireAuth(request, ['SUPER_ADMIN']);
  if (!auth) {
    return NextResponse.json({ error: 'SUPER_ADMIN session required' }, { status: 403 });
  }

  const now = new Date();
  const results: Record<string, number> = {};

  try {
    // ── Resolve employees ────────────────────────────────────────────────────
    const employees = await prisma.employee.findMany({
      take: 20,
      orderBy: { createdAt: 'asc' },
      select: { id: true, firstName: true, lastName: true, companyId: true },
    });
    if (employees.length === 0) {
      return NextResponse.json({ error: 'No employees found — run main seed first' }, { status: 404 });
    }
    const adminId = employees[0].id;

    // ── 1. Benefit Plans ─────────────────────────────────────────────────────
    const benefitPlans = [
      { name: 'Group Health Insurance – Family Floater', type: 'HEALTH', provider: 'Star Health Insurance', description: 'Covers employee + spouse + 2 children. Cashless at 5000+ hospitals.', coverageAmount: 500000, premiumEmployee: 2500, premiumEmployer: 5000 },
      { name: 'Term Life Insurance', type: 'LIFE', provider: 'LIC of India', description: '1 crore sum assured term cover for all permanent employees.', coverageAmount: 10000000, premiumEmployee: 0, premiumEmployer: 8000 },
      { name: 'Dental & Vision Care', type: 'DENTAL', provider: 'Care Health', description: 'Annual dental cleaning, 2 consultations, spectacles up to ₹5,000.', coverageAmount: 15000, premiumEmployee: 500, premiumEmployer: 1000 },
      { name: 'National Pension Scheme (NPS)', type: 'RETIREMENT', provider: 'HDFC Pension Fund', description: 'Employer contributes 10% of basic salary. Tax benefit under 80CCD(2).', coverageAmount: null, premiumEmployee: null, premiumEmployer: null },
      { name: 'Personal Accident Cover', type: 'ACCIDENT', provider: 'Bajaj Allianz', description: '₹25L accidental death & disability cover. No medical tests required.', coverageAmount: 2500000, premiumEmployee: 0, premiumEmployer: 1200 },
      { name: 'Wellness & Gym Allowance', type: 'WELLNESS', provider: 'CultFit / Anytime Fitness', description: 'Monthly reimbursement of up to ₹2,000 for fitness memberships.', coverageAmount: 24000, premiumEmployee: 0, premiumEmployer: 2000 },
    ];
    let bpCreated = 0;
    for (const bp of benefitPlans) {
      const exists = await prisma.benefitPlan.findFirst({ where: { name: bp.name } });
      if (!exists) { await prisma.benefitPlan.create({ data: { ...bp, isActive: true, company: { connect: { id: employees[0].companyId } } } }); bpCreated++; }
    }
    results.benefitPlans = bpCreated;

    // Enroll first 10 employees in health + life plans
    const plans = await prisma.benefitPlan.findMany({ take: 3 });
    let enrollCreated = 0;
    for (const emp of employees.slice(0, 10)) {
      for (const plan of plans) {
        const exists = await prisma.benefitEnrollment.findFirst({ where: { employeeId: emp.id, planId: plan.id } });
        if (!exists) {
          await prisma.benefitEnrollment.create({ data: { employeeId: emp.id, planId: plan.id, status: 'ACTIVE', enrolledAt: subDays(now, rnd(30, 180)), companyId: emp.companyId } });
          enrollCreated++;
        }
      }
    }
    results.benefitEnrollments = enrollCreated;

    // ── 2. Surveys ───────────────────────────────────────────────────────────
    const surveyDefs = [
      {
        title: 'Q1 2026 Employee Pulse Survey',
        type: 'PULSE', status: 'ACTIVE',
        description: 'Quick 5-question pulse check on engagement, workload, and manager support.',
        startDate: subDays(now, 7), endDate: addDays(now, 14),
        questions: [
          { text: 'How satisfied are you with your current role?', type: 'RATING', order: 1 },
          { text: 'Do you feel your workload is manageable?', type: 'YES_NO', order: 2 },
          { text: 'Rate your manager\'s support and communication.', type: 'RATING', order: 3 },
          { text: `How likely are you to recommend ${PRODUCT_NAME} as a great place to work? (0-10)`, type: 'NPS', order: 4 },
          { text: 'What one thing would most improve your day-to-day experience?', type: 'TEXT', order: 5 },
        ],
      },
      {
        title: 'Annual eNPS Survey 2025-26',
        type: 'ENPS', status: 'CLOSED',
        description: 'Annual Employee Net Promoter Score survey. Results shared with leadership.',
        startDate: subDays(now, 60), endDate: subDays(now, 30),
        questions: [
          { text: `On a scale of 0–10, how likely are you to recommend ${PRODUCT_NAME} as an employer?`, type: 'NPS', order: 1 },
          { text: 'What is the primary reason for your score?', type: 'TEXT', order: 2 },
          { text: 'Rate your satisfaction with company culture and values.', type: 'RATING', order: 3 },
          { text: 'Rate your satisfaction with compensation and benefits.', type: 'RATING', order: 4 },
          { text: 'Rate your satisfaction with growth and career opportunities.', type: 'RATING', order: 5 },
        ],
      },
      {
        title: 'Remote Work Experience Survey',
        type: 'CUSTOM', status: 'DRAFT',
        description: 'Assessing the effectiveness of hybrid and remote work arrangements.',
        startDate: addDays(now, 7), endDate: addDays(now, 28),
        questions: [
          { text: 'How many days per week do you prefer working from home?', type: 'MULTIPLE_CHOICE', options: ['1 day', '2 days', '3 days', '4 days', 'Full remote'], order: 1 },
          { text: 'Do you have a comfortable home office setup?', type: 'YES_NO', order: 2 },
          { text: 'Rate the effectiveness of virtual team collaboration tools.', type: 'RATING', order: 3 },
          { text: 'Any suggestions for improving the remote work policy?', type: 'TEXT', order: 4 },
        ],
      },
    ];
    let surveyCreated = 0;
    for (const sd of surveyDefs) {
      const exists = await prisma.survey.findFirst({ where: { title: sd.title } });
      if (!exists) {
        const survey = await prisma.survey.create({
          data: {
            title: sd.title, description: sd.description, type: sd.type,
            status: sd.status, targetRoles: 'ALL',
            startDate: sd.startDate, endDate: sd.endDate,
            isAnonymous: true, createdById: adminId,
            company: { connect: { id: employees[0].companyId } },
          },
        });
        for (const q of sd.questions) {
          await prisma.surveyQuestion.create({
            data: {
              surveyId: survey.id, text: q.text, type: q.type,
              options: (q as { options?: string[] }).options ? JSON.stringify((q as { options: string[] }).options) : null,
              order: q.order, isRequired: true, companyId: employees[0].companyId,
            },
          });
        }
        surveyCreated++;
      }
    }
    results.surveys = surveyCreated;

    // ── 3. Internal Job Postings ─────────────────────────────────────────────
    const jobDefs = [
      { title: 'Senior Backend Engineer – Node.js', employmentType: 'FULL_TIME', status: 'ACTIVE', location: 'Bengaluru / Remote', description: 'We are looking for a Senior Backend Engineer to join our Platform team. You will design and build scalable APIs, own microservices, and drive technical decisions.\n\nResponsibilities:\n• Design high-throughput REST and GraphQL APIs\n• Own services end-to-end from design to production\n• Mentor junior engineers and conduct code reviews', requirements: '5+ years Node.js, TypeScript, PostgreSQL. Experience with AWS or GCP. Strong fundamentals in system design.', salaryRange: { min: 2200000, max: 3200000, currency: 'INR' }, closingDate: addDays(now, 30) },
      { title: 'Product Manager – Growth', employmentType: 'FULL_TIME', status: 'ACTIVE', location: 'Mumbai', description: 'Own the growth product roadmap, work closely with engineering, design, and marketing to drive user acquisition and retention metrics.', requirements: '3+ years PM experience at a B2B SaaS company. Strong data analysis skills with SQL and analytics tools. MBA preferred.', salaryRange: { min: 2800000, max: 4000000, currency: 'INR' }, closingDate: addDays(now, 21) },
      { title: 'Data Analyst – People Analytics', employmentType: 'FULL_TIME', status: 'ACTIVE', location: 'Bengaluru', description: 'Join the People team to build dashboards, analyse attrition trends, and provide data-driven insights to HR leadership.', requirements: '2+ years data analysis experience. Proficient in SQL, Python, and Tableau/Power BI. HR analytics background a plus.', salaryRange: { min: 1200000, max: 1800000, currency: 'INR' }, closingDate: addDays(now, 14) },
      { title: 'UI/UX Designer – Mobile', employmentType: 'FULL_TIME', status: 'DRAFT', location: 'Bengaluru / Pune', description: 'Design world-class mobile experiences for our employee-facing apps. Work alongside product and engineering from concept to launch.', requirements: '3+ years mobile UI/UX design. Strong Figma skills, user research experience, a portfolio demonstrating mobile-first thinking.', salaryRange: { min: 1500000, max: 2200000, currency: 'INR' }, closingDate: addDays(now, 45) },
      { title: 'Payroll Specialist', employmentType: 'FULL_TIME', status: 'FILLED', location: 'Delhi NCR', description: 'Manage end-to-end payroll processing for 500+ employees, ensure statutory compliance (PF, ESIC, PT, TDS), and handle employee queries.', requirements: '4+ years Indian payroll processing experience. Knowledge of labour laws, tax regulations, and HRMS tools.', salaryRange: { min: 800000, max: 1200000, currency: 'INR' }, closingDate: subDays(now, 15) },
    ];
    let jobCreated = 0;
    for (const jd of jobDefs) {
      const exists = await prisma.internalJobPosting.findFirst({ where: { title: jd.title } });
      if (!exists) {
        await prisma.internalJobPosting.create({
          data: {
            title: jd.title, employmentType: jd.employmentType,
            status: jd.status, location: jd.location,
            description: jd.description, requirements: jd.requirements,
            salaryRange: JSON.stringify(jd.salaryRange),
            closingDate: jd.closingDate,
            postedAt: jd.status === 'ACTIVE' ? subDays(now, rnd(5, 20)) : null,
            createdById: adminId,
            company: { connect: { id: employees[0].companyId } },
          },
        });
        jobCreated++;
      }
    }
    results.jobPostings = jobCreated;

    // ── 4. Compensation Reviews ──────────────────────────────────────────────
    const cycleLabel = 'FY 2024-25 Annual Increment';
    const cycleYear = 2025;
    let compCreated = 0;
    for (const emp of employees.slice(0, 12)) {
      const exists = await prisma.compensationReview.findFirst({ where: { employeeId: emp.id, cycleYear, cycleLabel } });
      if (!exists) {
        const currentSalary = rnd(800000, 3000000);
        const incrementPct = rnd(8, 20);
        const proposedSalary = Math.round(currentSalary * (1 + incrementPct / 100));
        const hasBonus = rnd(0, 1) === 1;
        const bonusTypes = ['PERFORMANCE', 'FESTIVAL', 'SPOT', 'RETENTION'] as const;
        await prisma.compensationReview.create({
          data: {
            employeeId: emp.id, cycleYear, cycleLabel,
            currentSalary, proposedSalary, incrementPct,
            bonus: hasBonus ? rnd(50000, 300000) : null,
            bonusType: hasBonus ? bonusTypes[rnd(0, bonusTypes.length - 1)] : null,
            bonusReason: hasBonus ? 'Exceptional Q4 performance' : null,
            status: ['DRAFT', 'SUBMITTED', 'APPROVED', 'APPROVED', 'APPROVED'][rnd(0, 4)],
            notes: 'Annual compensation review as per FY 2024-25 performance cycle.',
            companyId: employees[0].companyId,
          },
        });
        compCreated++;
      }
    }
    results.compensationReviews = compCreated;

    // ── 5. Document Templates ────────────────────────────────────────────────
    const templateDefs = [
      {
        name: 'Offer Letter – Full Time',
        type: 'OFFER_LETTER',
        description: 'Standard offer letter for full-time employees.',
        content: `Dear {{employee_name}},\n\nWe are delighted to extend this offer of employment to you for the position of {{designation}} in our {{department}} team.\n\nYour employment will commence on {{joining_date}}. Your gross annual CTC will be ₹{{annual_ctc}}.\n\nThis offer is subject to satisfactory completion of background verification and submission of all required documents.\n\nWe look forward to welcoming you.\n\nWarm regards,\n{{hr_name}}\nHR Business Partner\n{{company_name}}`,
        variables: ['employee_name', 'designation', 'department', 'joining_date', 'annual_ctc', 'hr_name'],
      },
      {
        name: 'Non-Disclosure Agreement (NDA)',
        type: 'NDA',
        description: 'Standard NDA for employees, contractors, and consultants.',
        content: `CONFIDENTIALITY AND NON-DISCLOSURE AGREEMENT\n\nThis Agreement is entered into between {{company_name}} ("Company") and {{employee_name}} ("Recipient") effective {{effective_date}}.\n\n1. CONFIDENTIAL INFORMATION: The Recipient agrees to keep confidential all proprietary information, trade secrets, and business data of the Company.\n\n2. NON-DISCLOSURE: The Recipient shall not disclose, reproduce, or use any Confidential Information for any purpose other than the performance of their duties.\n\n3. DURATION: This obligation shall survive the termination of employment for a period of 2 years.\n\nSigned by: {{employee_name}}\nDate: {{signing_date}}`,
        variables: ['employee_name', 'effective_date', 'signing_date'],
      },
      {
        name: 'Relieving Letter',
        type: 'RELIEVING',
        description: 'Issued to employees on their last working day confirming full and final settlement.',
        content: `TO WHOM IT MAY CONCERN\n\nThis is to certify that {{employee_name}} (Employee ID: {{employee_code}}) was employed with {{company_name}} as {{designation}} from {{joining_date}} to {{last_working_date}}.\n\n{{employee_name}} has been relieved from their duties on {{last_working_date}} and has no pending dues or obligations with the company.\n\nWe wish them all the best in their future endeavours.\n\n{{hr_name}}\nHR Manager\n{{company_name}}`,
        variables: ['employee_name', 'employee_code', 'designation', 'joining_date', 'last_working_date', 'hr_name'],
      },
      {
        name: 'Annual Appraisal Letter',
        type: 'APPRAISAL',
        description: 'Appraisal letter communicating salary revision and performance rating.',
        content: `Dear {{employee_name}},\n\nWe are pleased to inform you that effective {{effective_date}}, your revised annual CTC will be ₹{{new_ctc}} (an increment of {{increment_pct}}% over your previous CTC of ₹{{old_ctc}}).\n\nYour performance rating for FY {{fy_year}} is: {{performance_rating}}/5.\n\nThis revision is in recognition of your valuable contributions and dedication.\n\nCongratulations and keep up the excellent work!\n\n{{manager_name}}\n{{hr_name}}`,
        variables: ['employee_name', 'effective_date', 'new_ctc', 'increment_pct', 'old_ctc', 'fy_year', 'performance_rating', 'manager_name', 'hr_name'],
      },
      {
        name: 'HR Policy Acknowledgement',
        type: 'POLICY',
        description: 'Employee acknowledgement form for the Employee Handbook and HR policies.',
        content: `POLICY ACKNOWLEDGEMENT FORM\n\nI, {{employee_name}}, acknowledge that I have received, read, and understood the Employee Handbook (Version {{handbook_version}}, dated {{policy_date}}).\n\nI agree to abide by all policies, procedures, and guidelines contained therein, including but not limited to:\n• Code of Conduct\n• Leave and Attendance Policy\n• IT Usage and Data Security Policy\n• Prevention of Sexual Harassment (POSH) Policy\n• Grievance Redressal Policy\n\nEmployee Signature: ______________________\nDate: {{acknowledgement_date}}`,
        variables: ['employee_name', 'handbook_version', 'policy_date', 'acknowledgement_date'],
      },
    ];
    let tplCreated = 0;
    for (const td of templateDefs) {
      const exists = await prisma.documentTemplate.findFirst({ where: { name: td.name } });
      if (!exists) {
        await prisma.documentTemplate.create({
          data: {
            name: td.name, type: td.type, description: td.description,
            content: td.content,
            variables: JSON.stringify(td.variables),
            isActive: true, createdById: adminId,
            company: { connect: { id: employees[0].companyId } },
          },
        });
        tplCreated++;
      }
    }
    results.documentTemplates = tplCreated;

    // ── 6. Holidays (Calendar Events) ───────────────────────────────────────
    const holidays = [
      { name: 'Republic Day', date: new Date(2026, 0, 26), type: 'NATIONAL', description: '77th Republic Day of India' },
      { name: 'Holi', date: new Date(2026, 2, 3), type: 'NATIONAL', description: 'Festival of Colours' },
      { name: 'Good Friday', date: new Date(2026, 3, 3), type: 'NATIONAL', description: 'Good Friday public holiday' },
      { name: 'Eid ul-Fitr', date: new Date(2026, 2, 21), type: 'NATIONAL', description: 'Eid ul-Fitr public holiday' },
      { name: 'Ambedkar Jayanti', date: new Date(2026, 3, 14), type: 'NATIONAL', description: 'Dr. B.R. Ambedkar Birthday' },
      { name: `${PRODUCT_NAME} Foundation Day`, date: new Date(2026, 3, 22), type: 'COMPANY', description: 'Company anniversary — half day + celebrations' },
      { name: 'Independence Day', date: new Date(2026, 7, 15), type: 'NATIONAL', description: '80th Independence Day of India' },
      { name: 'Gandhi Jayanti', date: new Date(2026, 9, 2), type: 'NATIONAL', description: '157th birth anniversary of Mahatma Gandhi' },
      { name: 'Dussehra', date: new Date(2026, 9, 2), type: 'NATIONAL', description: 'Vijaya Dashami' },
      { name: 'Diwali', date: new Date(2026, 9, 20), type: 'NATIONAL', description: 'Festival of Lights' },
      { name: 'Christmas', date: new Date(2026, 11, 25), type: 'NATIONAL', description: 'Christmas Day' },
      { name: 'Year-End Team Outing', date: new Date(2026, 11, 28), type: 'COMPANY', description: 'Annual company celebration and awards night' },
    ];
    let holCreated = 0;
    for (const h of holidays) {
      const exists = await prisma.holiday.findFirst({ where: { name: h.name, date: h.date } });
      if (!exists) {
        await prisma.holiday.create({ data: { name: h.name, date: h.date, type: h.type, description: h.description, recurring: true, company: { connect: { id: employees[0].companyId } } } });
        holCreated++;
      }
    }
    results.holidays = holCreated;

    // ── 7. Announcements ─────────────────────────────────────────────────────
    const announcements = [
      { title: '🎉 Q1 2026 Revenue Milestone — ₹10 Cr!', content: `We are thrilled to announce that ${PRODUCT_NAME} crossed ₹10 crore in ARR this quarter. This is a testament to the hard work and dedication of every team member. Celebrations planned for Friday!`, type: 'CELEBRATION', isPinned: true },
      { title: 'Updated Work From Home Policy', content: 'Effective May 1, 2026, employees may work from home up to 3 days per week with manager approval. Please refer to the updated Employee Handbook for full details.', type: 'POLICY_UPDATE', isPinned: true },
      { title: 'Health Insurance Renewal — Action Required', content: 'Our group health insurance policy renews on June 1. Please update your nominee and dependent details in the HRMS portal by May 20. Contact HR for assistance.', type: 'WARNING', isPinned: false },
      { title: 'Office Closure — Diwali Long Weekend', content: 'The office will be closed from October 20–22 (Tuesday to Thursday) for Diwali. Regular operations resume October 23 (Friday).', type: 'INFO', isPinned: false },
      { title: 'Mandatory POSH Training', content: 'All employees must complete the annual POSH (Prevention of Sexual Harassment) awareness training by May 31. Access it via the Training portal under Mandatory Courses.', type: 'URGENT', isPinned: false },
    ];
    let annCreated = 0;
    for (const a of announcements) {
      const exists = await prisma.announcement.findFirst({ where: { title: a.title } });
      if (!exists) {
        await prisma.announcement.create({
          data: {
            ...a, targetRoles: 'ALL',
            publishedAt: subDays(now, rnd(1, 30)),
            expiresAt: addDays(now, rnd(30, 90)),
            createdById: adminId,
            company: { connect: { id: employees[0].companyId } },
          },
        });
        annCreated++;
      }
    }
    results.announcements = annCreated;

    // ── 8. Help Desk Tickets ─────────────────────────────────────────────────
    const ticketDefs = [
      { code: 'TKT-001', title: 'Laptop running very slow — requires RAM upgrade', category: 'IT', priority: 'HIGH', status: 'IN_PROGRESS', description: 'My laptop (MacBook Pro 2020, 8GB RAM) is extremely slow when running Docker and VS Code simultaneously. Requesting RAM upgrade or device replacement.' },
      { code: 'TKT-002', title: 'Unable to access Figma enterprise license', category: 'IT', priority: 'MEDIUM', status: 'OPEN', description: 'Getting "Seat limit reached" error when logging into Figma. Need access restored as I have a design review tomorrow.' },
      { code: 'TKT-003', title: 'Office chair replacement — back pain issues', category: 'FACILITIES', priority: 'MEDIUM', status: 'RESOLVED', description: 'Current chair is causing back pain. Requesting ergonomic chair replacement as recommended by company physiotherapist.', resolution: 'Ergonomic chair (Herman Miller Aeron) has been ordered and will be delivered within 3 business days.' },
      { code: 'TKT-004', title: 'Payslip for March 2026 not generated', category: 'PAYROLL', priority: 'HIGH', status: 'RESOLVED', description: 'My March 2026 payslip is not visible in the HRMS portal. Salary was credited but payslip PDF is missing.', resolution: 'Payslip has been regenerated and is now available in the portal under Payslips.' },
      { code: 'TKT-005', title: 'VPN not working on new MacBook M3', category: 'IT', priority: 'URGENT', status: 'OPEN', description: 'Unable to connect to office VPN on the new MacBook M3. Getting "Authentication Failed" error. Cannot access internal tools while WFH.' },
      { code: 'TKT-006', title: 'Request for additional monitor', category: 'FACILITIES', priority: 'LOW', status: 'CLOSED', description: 'Requesting a second monitor for productivity improvement. Happy with either 24" or 27" Dell/LG.', resolution: 'Approved. Monitor collected from IT store on April 15.' },
    ];
    let ticketCreated = 0;
    for (let i = 0; i < Math.min(ticketDefs.length, employees.length); i++) {
      const td = ticketDefs[i];
      const exists = await prisma.helpTicket.findFirst({ where: { ticketCode: td.code } });
      if (!exists) {
        await prisma.helpTicket.create({
          data: {
            ticketCode: td.code, employeeId: employees[i % employees.length].id,
            title: td.title, description: td.description,
            category: td.category, priority: td.priority, status: td.status,
            assignedTo: td.status !== 'OPEN' ? adminId : null,
            resolvedAt: td.status === 'RESOLVED' || td.status === 'CLOSED' ? subDays(now, rnd(1, 10)) : null,
            closedAt: td.status === 'CLOSED' ? subDays(now, rnd(1, 5)) : null,
            resolution: (td as { resolution?: string }).resolution ?? null,
            companyId: employees[0].companyId,
          },
        });
        ticketCreated++;
      }
    }
    results.helpTickets = ticketCreated;

    return NextResponse.json({ success: true, seeded: results });
  } catch (err) {
    console.error('[seed-modules]', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unknown error' }, { status: 500 });
  }
}
