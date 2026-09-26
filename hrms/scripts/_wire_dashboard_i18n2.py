# -*- coding: utf-8 -*-
from pathlib import Path
import re

path = Path(r'c:\Users\hp\Downloads\v10\hrms\src\app\hrms\dashboard\page.tsx')
text = path.read_text(encoding='utf-8')

reps = [
    # Fourth stat cards
    (
        'return <StatCard title="Open Positions" value={rs.openPositions} change={`${rs.activeApplicants} active applicants`} trend="neutral"',
        "return <StatCard title={t('hrmsDash.openPositions')} value={rs.openPositions} change={tv('hrmsDash.activeApplicants', { count: rs.activeApplicants })} trend=\"neutral\"",
    ),
    (
        'return <StatCard title="Net Pay (Last Run)" value={compactCurr(ps.netPay)} change={ps.lastRunName} trend="up"',
        "return <StatCard title={t('hrmsDash.netPayLastRun')} value={compactCurr(ps.netPay)} change={ps.lastRunName} trend=\"up\"",
    ),
    (
        'return <StatCard title="Team on Leave Today" value={ts.onLeaveToday} change={`of ${ts.membersTotal} members`} trend="neutral"',
        "return <StatCard title={t('hrmsDash.teamOnLeaveToday')} value={ts.onLeaveToday} change={tv('hrmsDash.ofMembers', { count: ts.membersTotal })} trend=\"neutral\"",
    ),
    (
        'return <StatCard title="Leave Available" value={Math.floor(totalAvail)} change="across all leave types" trend="up"',
        "return <StatCard title={t('hrmsDash.leaveAvailable')} value={Math.floor(totalAvail)} change={t('hrmsDash.acrossLeaveTypes')} trend=\"up\"",
    ),
    (
        "change={isEmployeeView ? (t('hrmsDash.thisMonth')) : '+2.3% vs last month'}",
        "change={isEmployeeView ? t('hrmsDash.thisMonth') : t('hrmsDash.vsLastMonth')}",
    ),
    # Payroll empty
    (
        'if (!ps) return <DashboardEmpty icon={<Receipt className="w-5 h-5" />} title="No payroll runs yet" description="Process your first payroll to see summary here." actionHref="/hrms/payroll" actionLabel="Go to Payroll" />;',
        "if (!ps) return <DashboardEmpty icon={<Receipt className=\"w-5 h-5\" />} title={t('hrmsDash.noPayrollRuns')} description={t('hrmsDash.noPayrollRunsDesc')} actionHref=\"/hrms/payroll\" actionLabel={t('hrmsDash.goToPayroll')} />;",
    ),
    (
        'Last Payroll Run',
        "{t('hrmsDash.lastPayrollRun')}",
    ),
    (
        '{ps.lastRunName} · {ps.employeeCount} employees',
        "{ps.lastRunName} · {tv('hrmsDash.employeesCount', { count: ps.employeeCount })}",
    ),
    (
        "{ label: 'Gross Pay', value: compactCurr(ps.gross), color: 'text-brand-700' }",
        "{ label: t('hrmsDash.grossPay'), value: compactCurr(ps.gross), color: 'text-brand-700' }",
    ),
    (
        "{ label: 'Deductions', value: compactCurr(ps.deductions), color: 'text-rose-600' }",
        "{ label: t('hrmsDash.deductions'), value: compactCurr(ps.deductions), color: 'text-rose-600' }",
    ),
    (
        "{ label: 'Net Pay', value: compactCurr(ps.netPay), color: 'text-emerald-700' }",
        "{ label: t('hrmsDash.netPay'), value: compactCurr(ps.netPay), color: 'text-emerald-700' }",
    ),
    (
        'View all payroll runs <ChevronRight',
        "{t('hrmsDash.viewAllPayrollRuns')} <ChevronRight",
    ),
    (
        "{ label: 'Payroll run processed', done: !!ps2, href: '/hrms/payroll' }",
        "{ label: t('hrmsDash.checkPayrollProcessed'), done: !!ps2, href: '/hrms/payroll' }",
    ),
    (
        "{ label: 'Disbursement completed', done: ps2?.lastRunStatus === 'DISBURSED', href: '/hrms/payroll' }",
        "{ label: t('hrmsDash.checkDisbursement'), done: ps2?.lastRunStatus === 'DISBURSED', href: '/hrms/payroll' }",
    ),
    (
        "{ label: 'Active employees on payroll', done: data.stats.totalEmployees > 0, href: '/hrms/employees' }",
        "{ label: t('hrmsDash.checkActiveOnPayroll'), done: data.stats.totalEmployees > 0, href: '/hrms/employees' }",
    ),
    (
        "{ label: 'Salary structures configured', done: data.stats.totalEmployees > 0, href: '/hrms/compensation' }",
        "{ label: t('hrmsDash.checkSalaryStructures'), done: data.stats.totalEmployees > 0, href: '/hrms/compensation' }",
    ),
    (
        'Payroll Compliance',
        "{t('hrmsDash.payrollCompliance')}",
    ),
    (
        '{doneCount}/{checks.length} complete',
        "{tv('hrmsDash.completeCount', { done: doneCount, total: checks.length })}",
    ),
    (
        'Team Overview',
        "{t('hrmsDash.teamOverview')}",
    ),
    (
        "{ label: 'On Leave Today', value: ts.onLeaveToday, icon: <UserMinus className=\"w-4 h-4 text-amber-600\" />, bg: 'bg-amber-50 border-amber-200' }",
        "{ label: t('hrmsDash.onLeaveToday'), value: ts.onLeaveToday, icon: <UserMinus className=\"w-4 h-4 text-amber-600\" />, bg: 'bg-amber-50 border-amber-200' }",
    ),
    (
        "{ label: 'Avg Rating', value: ts.avgPerformanceRating > 0 ? `${ts.avgPerformanceRating}/5` : '—', icon: <Star className=\"w-4 h-4 text-violet-600\" />, bg: 'bg-violet-50 border-violet-200' }",
        "{ label: t('hrmsDash.avgRating'), value: ts.avgPerformanceRating > 0 ? `${ts.avgPerformanceRating}/5` : '—', icon: <Star className=\"w-4 h-4 text-violet-600\" />, bg: 'bg-violet-50 border-violet-200' }",
    ),
    (
        "{ label: 'Open Goals', value: ts.pendingGoals, icon: <Target className=\"w-4 h-4 text-brand-600\" />, bg: 'bg-brand-50 border-brand-200' }",
        "{ label: t('hrmsDash.openGoals'), value: ts.pendingGoals, icon: <Target className=\"w-4 h-4 text-brand-600\" />, bg: 'bg-brand-50 border-brand-200' }",
    ),
    (
        'Team capacity today',
        "{t('hrmsDash.teamCapacityToday')}",
    ),
    (
        '{ts.membersTotal - ts.onLeaveToday} of {ts.membersTotal} available',
        "{tv('hrmsDash.availableOfTotal', { available: ts.membersTotal - ts.onLeaveToday, total: ts.membersTotal })}",
    ),
    (
        '/>Available: {ts.membersTotal - ts.onLeaveToday}</span>',
        "/>{tv('hrmsDash.availableCount', { count: ts.membersTotal - ts.onLeaveToday })}</span>",
    ),
    (
        '/>On leave: {ts.onLeaveToday}</span>',
        "/>{tv('hrmsDash.onLeaveCount', { count: ts.onLeaveToday })}</span>",
    ),
    (
        'View team dashboard <ChevronRight',
        "{t('hrmsDash.viewTeamDashboard')} <ChevronRight",
    ),
    (
        'My Leave Balance',
        "{t('hrmsDash.myLeaveBalance')}",
    ),
    (
        'View leaves <ChevronRight',
        "{t('hrmsDash.viewLeaves')} <ChevronRight",
    ),
    (
        '{b.available} of {b.total} days remaining',
        "{tv('hrmsDash.daysRemaining', { available: b.available, total: b.total })}",
    ),
    (
        'title="No leave balances" description="Your HR team will allocate leave balances for this year."',
        "title={t('hrmsDash.noLeaveBalances')} description={t('hrmsDash.noLeaveBalancesDesc')}",
    ),
    (
        "const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];",
        "const months = MONTH_KEYS.map((k) => t(k));",
    ),
    (
        'Last Payslip · {months[slip.month - 1]} {slip.year}',
        "{tv('hrmsDash.lastPayslip', { month: months[slip.month - 1], year: slip.year })}",
    ),
    (
        'net pay',
        "{t('hrmsDash.netPayLabel')}",
    ),
    (
        '>Download</Link>',
        ">{t('hrmsDash.download')}</Link>",
    ),
    (
        "{tasksLeft} onboarding task{tasksLeft > 1 ? 's' : ''} remaining",
        "{tasksLeft > 1 ? tv('hrmsDash.onboardingTasksLeftPlural', { count: tasksLeft }) : tv('hrmsDash.onboardingTasksLeft', { count: tasksLeft })}",
    ),
    (
        'Complete your onboarding checklist',
        "{t('hrmsDash.completeOnboarding')}",
    ),
    (
        '>View</Link>',
        ">{t('hrmsDash.view')}</Link>",
    ),
    (
        'Upcoming Training',
        "{t('hrmsDash.upcomingTraining')}",
    ),
    (
        'Hiring Pipeline',
        "{t('hrmsDash.hiringPipeline')}",
    ),
    (
        'View all <ChevronRight',
        "{t('hrmsDash.viewAll')} <ChevronRight",
    ),
    (
        "{ label: 'Open Positions', value: rs?.openPositions ?? 0, color: 'bg-violet-500', bg: 'bg-violet-50 border-violet-200', icon: <Briefcase className=\"w-4 h-4 text-violet-600\" /> }",
        "{ label: t('hrmsDash.openPositions'), value: rs?.openPositions ?? 0, color: 'bg-violet-500', bg: 'bg-violet-50 border-violet-200', icon: <Briefcase className=\"w-4 h-4 text-violet-600\" /> }",
    ),
    (
        "{ label: 'Active Candidates', value: rs?.activeApplicants ?? 0, color: 'bg-brand-500', bg: 'bg-brand-50 border-brand-200', icon: <UserCheck className=\"w-4 h-4 text-brand-600\" /> }",
        "{ label: t('hrmsDash.activeCandidates'), value: rs?.activeApplicants ?? 0, color: 'bg-brand-500', bg: 'bg-brand-50 border-brand-200', icon: <UserCheck className=\"w-4 h-4 text-brand-600\" /> }",
    ),
    (
        "{ label: 'Interviews This Week', value: rs?.interviewsThisWeek ?? 0, color: 'bg-emerald-500', bg: 'bg-emerald-50 border-emerald-200', icon: <CalendarDays className=\"w-4 h-4 text-emerald-600\" /> }",
        "{ label: t('hrmsDash.interviewsThisWeek'), value: rs?.interviewsThisWeek ?? 0, color: 'bg-emerald-500', bg: 'bg-emerald-50 border-emerald-200', icon: <CalendarDays className=\"w-4 h-4 text-emerald-600\" /> }",
    ),
    (
        "{ label: 'Requisitions', href: '/hrms/recruitment/requisitions' }",
        "{ label: t('hrmsDash.requisitions'), href: '/hrms/recruitment/requisitions' }",
    ),
    (
        "{ label: 'Candidates', href: '/hrms/recruitment/candidates' }",
        "{ label: t('hrmsDash.candidates'), href: '/hrms/recruitment/candidates' }",
    ),
    (
        "{ label: 'Interviews', href: '/hrms/recruitment/interviews' }",
        "{ label: t('hrmsDash.interviews'), href: '/hrms/recruitment/interviews' }",
    ),
    (
        'Recruitment Snapshot',
        "{t('hrmsDash.recruitmentSnapshot')}",
    ),
    (
        'View jobs <ChevronRight',
        "{t('hrmsDash.viewJobs')} <ChevronRight",
    ),
    (
        "{ label: 'Open Positions', value: rs.openPositions, icon: <Briefcase className=\"w-4 h-4 text-violet-600\" />, bg: 'bg-violet-50 border-violet-200' }",
        "{ label: t('hrmsDash.openPositions'), value: rs.openPositions, icon: <Briefcase className=\"w-4 h-4 text-violet-600\" />, bg: 'bg-violet-50 border-violet-200' }",
    ),
    (
        "{ label: 'Active Applicants', value: rs.activeApplicants, icon: <UserCheck className=\"w-4 h-4 text-brand-600\" />, bg: 'bg-brand-50 border-brand-200' }",
        "{ label: t('hrmsDash.activeApplicantsLabel'), value: rs.activeApplicants, icon: <UserCheck className=\"w-4 h-4 text-brand-600\" />, bg: 'bg-brand-50 border-brand-200' }",
    ),
    (
        "{ label: 'Interviews This Week', value: rs.interviewsThisWeek, icon: <CalendarDays className=\"w-4 h-4 text-emerald-600\" />, bg: 'bg-emerald-50 border-emerald-200' }",
        "{ label: t('hrmsDash.interviewsThisWeek'), value: rs.interviewsThisWeek, icon: <CalendarDays className=\"w-4 h-4 text-emerald-600\" />, bg: 'bg-emerald-50 border-emerald-200' }",
    ),
    (
        'title="No departments yet" description="Create your first department to see workforce distribution." actionHref="/hrms/departments" actionLabel="Add department"',
        "title={t('hrmsDash.noDepartments')} description={t('hrmsDash.noDepartmentsDesc')} actionHref=\"/hrms/departments\" actionLabel={t('hrmsDash.addDepartment')}",
    ),
    (
        'title="No upcoming events" description="Holidays and training programs will show up here when scheduled."',
        "title={t('hrmsDash.noUpcomingEvents')} description={t('hrmsDash.noUpcomingEventsDesc')}",
    ),
    (
        'title="No quick actions"\n                    description="Your role doesn’t have any quick actions wired up."',
        "title={t('hrmsDash.noQuickActions')}\n                    description={t('hrmsDash.noQuickActionsDesc')}",
    ),
    (
        'title="All quiet" description="No recent HR activity in the last 24 hours."',
        "title={t('hrmsDash.allQuiet')} description={t('hrmsDash.allQuietDesc')}",
    ),
]

# caught up - curly apostrophe variants
for title in ["You’re all caught up", "You're all caught up"]:
    old = f'<p className="text-sm font-semibold text-stone-900">{title}</p>'
    new = '<p className="text-sm font-semibold text-stone-900">{t(\'hrmsDash.allCaughtUp\')}</p>'
    if old in text:
        text = text.replace(old, new, 1)
        print('caught up title')

old_desc = '<p className="text-xs text-stone-500">No pending approvals or reviews right now.</p>'
if old_desc in text:
    text = text.replace(old_desc, '<p className="text-xs text-stone-500">{t(\'hrmsDash.allCaughtUpDesc\')}</p>', 1)
    print('caught up desc')

# curly apostrophe for noQuickActions
for desc in [
    "Your role doesn’t have any quick actions wired up.",
    "Your role doesn't have any quick actions wired up.",
]:
    old = f'description="{desc}"'
    new = "description={t('hrmsDash.noQuickActionsDesc')}"
    if old in text:
        # also need title nearby
        text = text.replace('title="No quick actions"', "title={t('hrmsDash.noQuickActions')}", 1)
        text = text.replace(old, new, 1)
        print('quick actions empty')

for old, new in reps:
    if old in text:
        text = text.replace(old, new)
        print('OK:', old[:55].replace('\n',' '))
    else:
        print('MISS:', old[:55].replace('\n',' '))

# Fix event title/type to cleaner helpers - leave as-is if working

path.write_text(text, encoding='utf-8')

# Scan leftovers - English-looking UI strings in quotes
patterns = [
    r'">[A-Z][a-zA-Z][^<{]{3,}<',
    r'title="[A-Z]',
    r'description="[A-Z]',
    r"label: '[A-Z]",
    r"change=\"[a-zA-Z]",
    r"change={`",
]
print('\n--- leftover scan hints ---')
for line_no, line in enumerate(text.splitlines(), 1):
    if any(x in line for x in ['Complete ', 'View ', 'No ', 'Team ', 'Open ', 'Active ', 'Last ', 'Payroll ', 'Hiring ', 'My ', 'Add ', 'Approve ', 'Process ', 'Dismiss', 'Download', 'Available', 'On leave', 'net pay', 'employees', 'complete', 'remaining', 'across ', 'active applicants', 'vs last']):
        if "t('" in line or 'tv(' in line or 'getActivity' in line or 'getTask' in line:
            continue
        if line.strip().startswith('//') or 'Section' in line or '──' in line:
            continue
        print(f'{line_no}: {line.strip()[:120]}')
PY
