# -*- coding: utf-8 -*-
from pathlib import Path

path = Path(r'c:\Users\hp\Downloads\v10\hrms\src\app\hrms\dashboard\page.tsx')
text = path.read_text(encoding='utf-8')

# Exact unique string replacements (old -> new)
reps = [
    (
        '<p className="font-semibold text-sm">Complete your company setup</p>',
        '<p className="font-semibold text-sm">{t(\'hrmsDash.setupBannerTitle\')}</p>',
    ),
    (
        '<p className="text-xs text-white/80 mt-0.5">Add your logo, brand colour and working hours to personalise the HRMS.</p>',
        '<p className="text-xs text-white/80 mt-0.5">{t(\'hrmsDash.setupBannerDesc\')}</p>',
    ),
    (
        '<Wand2 className="w-3.5 h-3.5" /> Complete Setup',
        '<Wand2 className="w-3.5 h-3.5" /> {t(\'hrmsDash.completeSetup\')}',
    ),
    (
        'aria-label="Dismiss"',
        "aria-label={t('hrmsDash.dismiss')}",
    ),
    (
        '<p className="font-semibold text-sm">Your profile is incomplete</p>',
        '<p className="font-semibold text-sm">{t(\'hrmsDash.profileBannerTitle\')}</p>',
    ),
    (
        '<p className="text-xs text-white/80 mt-0.5">Add your emergency contact and bank details to ensure smooth payroll processing.</p>',
        '<p className="text-xs text-white/80 mt-0.5">{t(\'hrmsDash.profileBannerDesc\')}</p>',
    ),
    (
        '>\n            Complete Profile\n          </Link>',
        ">\n            {t('hrmsDash.completeProfile')}\n          </Link>",
    ),
    (
        '<p className="text-xs text-white/80 mt-0.5">Sign up for free to create your own company and start managing your workforce.</p>',
        '<p className="text-xs text-white/80 mt-0.5">{t(\'hrmsDash.demoBannerDesc\')}</p>',
    ),
    (
        '<Building2 className="w-3.5 h-3.5" /> Create Your Company',
        '<Building2 className="w-3.5 h-3.5" /> {t(\'hrmsDash.createCompany\')}',
    ),
]

# Handle curly apostrophe demo title
for variant in [
    "You’re exploring the demo — data is read-only",
    "You're exploring the demo — data is read-only",
]:
    old = f'<p className="font-semibold text-sm">{variant}</p>'
    new = '<p className="font-semibold text-sm">{t(\'hrmsDash.demoBannerTitle\')}</p>'
    if old in text:
        text = text.replace(old, new, 1)
        print('replaced demo title')

# Subtitle block
old_sub = '''                <span>{
                  userRole === 'EMPLOYEE'
                    ? "Here\\u2019s your personal HR summary for today"
                    : userRole === 'MANAGER'
                      ? "Here\\u2019s your team overview for today"
                      : txt.subtitle
                }</span>'''
new_sub = '''                <span>{
                  userRole === 'EMPLOYEE'
                    ? t('hrmsDash.subtitleEmployee')
                    : userRole === 'MANAGER'
                      ? t('hrmsDash.subtitleManager')
                      : t('hrmsDash.subtitle')
                }</span>'''
if old_sub in text:
    text = text.replace(old_sub, new_sub, 1)
    print('replaced subtitle')
else:
    # try raw unicode apostrophe form as in source
    old_sub2 = '''                <span>{
                  userRole === 'EMPLOYEE'
                    ? "Here\u2019s your personal HR summary for today"
                    : userRole === 'MANAGER'
                      ? "Here\u2019s your team overview for today"
                      : txt.subtitle
                }</span>'''
    if old_sub2 in text:
        text = text.replace(old_sub2, new_sub, 1)
        print('replaced subtitle (unicode)')
    else:
        print('MISS subtitle block')
        # show nearby
        i = text.find('personal HR summary')
        print(repr(text[i-80:i+200]) if i>=0 else 'not found')

for old, new in reps:
    c = text.count(old)
    if c == 0:
        print('MISS:', old[:70])
    else:
        text = text.replace(old, new)
        print(f'OK x{c}:', old[:50])

# txt.* replacements
txt_map = {
    'txt.myDepartment ?? \'My department\'': "t('hrmsDash.myDepartment')",
    'txt.teamSize ?? \'Team size\'': "t('hrmsDash.teamSize')",
    'txt.totalEmployees': "t('hrmsDash.totalEmployees')",
    'txt.myAttendance ?? \'My attendance (MTD)\'': "t('hrmsDash.myAttendance')",
    'txt.teamAttendance ?? \'Team attendance today\'': "t('hrmsDash.teamAttendance')",
    'txt.attendanceRate': "t('hrmsDash.attendanceRate')",
    'txt.myPendingLeaves ?? \'My pending leaves\'': "t('hrmsDash.myPendingLeaves')",
    'txt.teamPendingLeaves ?? \'Team pending leaves\'': "t('hrmsDash.teamPendingLeaves')",
    'txt.pendingLeaves': "t('hrmsDash.pendingLeaves')",
    'txt.thisMonth ?? \'\'': "t('hrmsDash.thisMonth')",
    'txt.thisMonth': "t('hrmsDash.thisMonth')",
    'txt.requiresApproval': "t('hrmsDash.requiresApproval')",
    'txt.departmentDistribution': "t('hrmsDash.departmentDistribution')",
    'txt.viewAnalytics': "t('hrmsDash.viewAnalytics')",
    'txt.upcomingEvents': "t('hrmsDash.upcomingEvents')",
    'txt.quickActions': "t('hrmsDash.quickActions')",
    'txt.recentActivity': "t('hrmsDash.recentActivity')",
    'txt.pendingTasks': "t('hrmsDash.pendingTasks')",
    'txt.addEmployee': "t('hrmsDash.addEmployee')",
    'txt.approveLeave': "t('hrmsDash.approveLeave')",
    'txt.processPayroll': "t('hrmsDash.processPayroll')",
    'txt.approveTimesheet ?? \'Approve timesheets\'': "t('hrmsDash.approveTimesheet')",
    'txt.applyLeave ?? \'Apply for leave\'': "t('hrmsDash.applyLeave')",
    'txt.submitTimesheet ?? \'Submit timesheet\'': "t('hrmsDash.submitTimesheet')",
    'txt.viewPayslips ?? \'View payslips\'': "t('hrmsDash.viewPayslips')",
    'txt.start': "t('hrmsDash.start')",
    'txt.review': "t('hrmsDash.review')",
    'txt.event?.[event.type] ?? event.title': "t(`hrmsDash.event.${event.type}`) !== `hrmsDash.event.${event.type}` ? t(`hrmsDash.event.${event.type}`) : event.title",
    'txt.eventType?.[event.type] ?? event.type': "t(`hrmsDash.eventType.${event.type}`) !== `hrmsDash.eventType.${event.type}` ? t(`hrmsDash.eventType.${event.type}`) : event.type",
}

for old, new in txt_map.items():
    if old in text:
        text = text.replace(old, new)
        print('txt OK:', old[:60])
    else:
        print('txt MISS:', old[:60])

path.write_text(text, encoding='utf-8')
print('done, remaining txt.', text.count('txt.'))
PY
