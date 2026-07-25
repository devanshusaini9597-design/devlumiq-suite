'use client';

// =============================================================================
// DASHBOARD PAGE — Section Start
// Role-aware dashboard hub. Fetches real data via API, falls back to EMPTY
// states (never fake/mock data) when the API is unreachable.
// Single generic layout for all roles — banners adapt per role.
// =============================================================================

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Users, UserPlus, CalendarDays, Clock, Wallet, ArrowUpRight, ArrowDownRight,
  AlertCircle, Award, ChevronRight, Sparkles, FileText, Code, Palette,
  TrendingUp, Megaphone, Headphones, HeartHandshake, Landmark, Lightbulb,
  UserCheck, Inbox, X, Wand2, Building2,
  Briefcase, BarChart3, Star, CheckCircle2, ListTodo, Receipt, PieChart,
  UserMinus, Target, DollarSign
} from 'lucide-react';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';
import type {
  DashboardResponse,
  RecruitmentSummary, PayrollSummary, TeamSummary,
  LeaveBalanceItem, LastPayslip,
} from '@/lib/hrms-dashboard-types';
import { useCurrency } from '@/hooks/useCurrency';
import { fetchCurrentEmployee, getCurrentEmployeeId, api } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { getEmptyDashboardData } from '@/lib/hrms-dashboard-db';
import { DashboardSkeleton } from '@/components/ui/LoadingSkeleton';
import { clientBundleRegisterUrl } from '@/lib/platform-urls';

const REGISTER_URL = clientBundleRegisterUrl();

// --- End Imports -----------------------------------------------------------

const dashboardDict: Record<string, any> = {
  en: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    subtitle: "Here's what's happening in your organization today",
    totalEmployees: 'Total Employees',
    attendanceRate: 'Attendance Rate',
    pendingLeaves: 'Pending Leaves',
    thisMonth: 'this month',
    requiresApproval: 'Requires approval',
    departmentDistribution: 'Department Distribution',
    upcomingEvents: 'Upcoming Events',
    viewAnalytics: 'View Analytics',
    quickActions: 'Quick Actions',
    recentActivity: 'Recent Activity',
    pendingTasks: 'Pending Tasks',
    review: 'Review',
    start: 'Start',
    addEmployee: 'Add Employee',
    approveLeave: 'Approve Leave',
    processPayroll: 'Process Payroll',
    loading: 'Loading dashboard...',
    eventType: { company: 'Company', deadline: 'Deadline', training: 'Training', payroll: 'Payroll' },
    event: {
      company: 'Team engagement session',
      deadline: 'Performance review deadline',
      training: 'New hire orientation',
      payroll: 'Payroll processing',
    },
    activity: {
      hire: { title: 'New employee joined', description: '{employee} joined {department}' },
      leave: { title: 'Leave request pending', description: '{count} leave requests pending approval' },
      review: { title: 'Review deadline', description: '{due} performance reviews due this week' },
      attendance: { title: 'Attendance alert', description: '{count} employees checked in late today' },
    },
    task: {
      leavePending: '{count} leave requests pending approval',
      timesheetPending: '{count} timesheets pending approval',
      reviewPending: '{count} performance reviews due',
    },
  },
  ar: { morning: 'صباح الخير', afternoon: 'مساء الخير', evening: 'مساء الخير', subtitle: 'هذا ما يحدث اليوم في مؤسستك', totalEmployees: 'إجمالي الموظفين', attendanceRate: 'معدل الحضور', pendingLeaves: 'الإجازات المعلقة', openPositions: 'الوظائف المفتوحة', thisMonth: 'هذا الشهر', requiresApproval: 'يتطلب موافقة', activeRequisitions: 'طلبات توظيف نشطة', departmentDistribution: 'توزيع الأقسام', upcomingEvents: 'الأحداث القادمة', viewAnalytics: 'عرض التحليلات', quickActions: 'إجراءات سريعة', recentActivity: 'النشاط الأخير', pendingTasks: 'المهام المعلقة', review: 'مراجعة', start: 'ابدأ', addEmployee: 'إضافة موظف', approveLeave: 'اعتماد إجازة', processPayroll: 'معالجة الرواتب', postJob: 'نشر وظيفة', loading: 'جاري تحميل لوحة التحكم...', eventType: { company: 'شركة', deadline: 'موعد نهائي', training: 'تدريب', payroll: 'الرواتب' }, event: { company: 'جلسة تفاعل الفريق', deadline: 'الموعد النهائي لمراجعة الأداء', training: 'تهيئة الموظفين الجدد', payroll: 'معالجة الرواتب' }, activity: { hire: { title: 'انضم موظف جديد', description: 'انضم {employee} إلى {department}' }, leave: { title: 'طلب إجازة معلق', description: '{count} طلبات إجازة بانتظار الموافقة' }, review: { title: 'موعد المراجعة', description: 'يوجد {due} مراجعات أداء مستحقة هذا الأسبوع' }, attendance: { title: 'تنبيه الحضور', description: 'تأخر {count} موظفين في تسجيل الحضور اليوم' } }, task: { leavePending: '{count} طلبات إجازة بانتظار الموافقة', timesheetPending: '{count} جداول دوام بانتظار الموافقة', reviewPending: '{count} مراجعات أداء مستحقة' } },
  es: { morning: 'Buenos dias', afternoon: 'Buenas tardes', evening: 'Buenas noches', subtitle: 'Esto es lo que sucede en tu organizacion hoy', totalEmployees: 'Empleados Totales', attendanceRate: 'Tasa de Asistencia', pendingLeaves: 'Permisos Pendientes', openPositions: 'Vacantes Abiertas', thisMonth: 'este mes', requiresApproval: 'Requiere aprobacion', activeRequisitions: 'Requisiciones activas', departmentDistribution: 'Distribucion por Departamento', upcomingEvents: 'Proximos Eventos', viewAnalytics: 'Ver Analitica', quickActions: 'Acciones Rapidas', recentActivity: 'Actividad Reciente', pendingTasks: 'Tareas Pendientes', review: 'Revisar', start: 'Iniciar', addEmployee: 'Agregar Empleado', approveLeave: 'Aprobar Permiso', processPayroll: 'Procesar Nomina', postJob: 'Publicar Vacante', loading: 'Cargando panel...', eventType: { company: 'Empresa', deadline: 'Fecha limite', training: 'Capacitacion', payroll: 'Nomina' }, event: { company: 'Sesion de equipo', deadline: 'Fecha limite de evaluacion', training: 'Induccion de nuevos ingresos', payroll: 'Procesamiento de nomina' }, activity: { hire: { title: 'Nuevo empleado incorporado', description: '{employee} se unio a {department}' }, leave: { title: 'Solicitud de permiso pendiente', description: '{count} solicitudes pendientes de aprobacion' }, review: { title: 'Fecha de evaluacion', description: '{due} evaluaciones vencen esta semana' }, attendance: { title: 'Alerta de asistencia', description: '{count} empleados llegaron tarde hoy' } }, task: { leavePending: '{count} solicitudes de permiso pendientes', timesheetPending: '{count} hojas de tiempo pendientes', reviewPending: '{count} evaluaciones pendientes' } },
  fr: { morning: 'Bonjour', afternoon: 'Bon apres-midi', evening: 'Bonsoir', subtitle: "Voici ce qui se passe dans votre organisation aujourd'hui", totalEmployees: 'Employes Totaux', attendanceRate: 'Taux de Presence', pendingLeaves: 'Conges en Attente', openPositions: 'Postes Ouverts', thisMonth: 'ce mois-ci', requiresApproval: 'Necessite approbation', activeRequisitions: 'Requisitions actives', departmentDistribution: 'Repartition des Departements', upcomingEvents: 'Evenements a Venir', viewAnalytics: 'Voir Analyses', quickActions: 'Actions Rapides', recentActivity: 'Activite Recente', pendingTasks: 'Taches en Attente', review: 'Examiner', start: 'Demarrer', addEmployee: 'Ajouter Employe', approveLeave: 'Approuver Conge', processPayroll: 'Traiter Paie', postJob: 'Publier Poste', loading: 'Chargement du tableau de bord...', eventType: { company: 'Entreprise', deadline: 'Echeance', training: 'Formation', payroll: 'Paie' }, event: { company: 'Session d equipe', deadline: 'Date limite des evaluations', training: 'Integration des nouveaux', payroll: 'Traitement de la paie' }, activity: { hire: { title: 'Nouvel employe arrive', description: '{employee} a rejoint {department}' }, leave: { title: 'Conge en attente', description: '{count} demandes en attente d approbation' }, review: { title: 'Echeance des evaluations', description: '{due} evaluations dues cette semaine' }, attendance: { title: 'Alerte de presence', description: '{count} employes en retard aujourd hui' } }, task: { leavePending: '{count} demandes de conge en attente', timesheetPending: '{count} feuilles de temps en attente', reviewPending: '{count} evaluations a traiter' } },
  de: { morning: 'Guten Morgen', afternoon: 'Guten Tag', evening: 'Guten Abend', subtitle: 'Das passiert heute in Ihrer Organisation', totalEmployees: 'Gesamtmitarbeiter', attendanceRate: 'Anwesenheitsrate', pendingLeaves: 'Offene Urlaube', openPositions: 'Offene Stellen', thisMonth: 'diesen Monat', requiresApproval: 'Benotigt Freigabe', activeRequisitions: 'Aktive Anforderungen', departmentDistribution: 'Abteilungsverteilung', upcomingEvents: 'Bevorstehende Termine', viewAnalytics: 'Analysen Anzeigen', quickActions: 'Schnellaktionen', recentActivity: 'Letzte Aktivitat', pendingTasks: 'Offene Aufgaben', review: 'Prufen', start: 'Starten', addEmployee: 'Mitarbeiter Hinzufugen', approveLeave: 'Urlaub Genehmigen', processPayroll: 'Lohnabrechnung Starten', postJob: 'Stelle Veroffentlichen', loading: 'Dashboard wird geladen...', eventType: { company: 'Firma', deadline: 'Frist', training: 'Training', payroll: 'Gehaltsabrechnung' }, event: { company: 'Team-Session', deadline: 'Frist fur Leistungsbeurteilung', training: 'Onboarding neuer Mitarbeiter', payroll: 'Gehaltslauf' }, activity: { hire: { title: 'Neuer Mitarbeiter gestartet', description: '{employee} ist {department} beigetreten' }, leave: { title: 'Urlaubsantrag offen', description: '{count} Urlaubsantrage warten auf Freigabe' }, review: { title: 'Review-Frist', description: '{due} Reviews sind diese Woche fallig' }, attendance: { title: 'Anwesenheitsalarm', description: '{count} Mitarbeiter kamen heute zu spat' } }, task: { leavePending: '{count} offene Urlaubsantrage', timesheetPending: '{count} offene Zeiterfassungen', reviewPending: '{count} offene Leistungsreviews' } },
  pt: { morning: 'Bom dia', afternoon: 'Boa tarde', evening: 'Boa noite', subtitle: 'Isto e o que esta acontecendo na sua organizacao hoje', totalEmployees: 'Total de Colaboradores', attendanceRate: 'Taxa de Presenca', pendingLeaves: 'Licencas Pendentes', openPositions: 'Vagas Abertas', thisMonth: 'este mes', requiresApproval: 'Requer aprovacao', activeRequisitions: 'Requisicoes ativas', departmentDistribution: 'Distribuicao por Departamento', upcomingEvents: 'Proximos Eventos', viewAnalytics: 'Ver Analiticos', quickActions: 'Acoes Rapidas', recentActivity: 'Atividade Recente', pendingTasks: 'Tarefas Pendentes', review: 'Revisar', start: 'Iniciar', addEmployee: 'Adicionar Colaborador', approveLeave: 'Aprovar Licenca', processPayroll: 'Processar Folha', postJob: 'Publicar Vaga', loading: 'Carregando dashboard...', eventType: { company: 'Empresa', deadline: 'Prazo', training: 'Treinamento', payroll: 'Folha' }, event: { company: 'Sessao de equipe', deadline: 'Prazo de avaliacao', training: 'Integracao de novos colaboradores', payroll: 'Processamento da folha' }, activity: { hire: { title: 'Novo colaborador entrou', description: '{employee} entrou em {department}' }, leave: { title: 'Solicitacao de licenca pendente', description: '{count} solicitacoes aguardando aprovacao' }, review: { title: 'Prazo de avaliacao', description: '{due} avaliacoes vencem nesta semana' }, attendance: { title: 'Alerta de presenca', description: '{count} colaboradores chegaram atrasados hoje' } }, task: { leavePending: '{count} solicitacoes de licenca pendentes', timesheetPending: '{count} folhas de ponto pendentes', reviewPending: '{count} avaliacoes pendentes' } },
  hi: { morning: 'सुप्रभात', afternoon: 'नमस्कार', evening: 'शुभ संध्या', subtitle: 'आज आपकी संस्था में यह हो रहा है', totalEmployees: 'कुल कर्मचारी', attendanceRate: 'उपस्थिति दर', pendingLeaves: 'लंबित छुट्टियां', openPositions: 'खुली पदों की संख्या', thisMonth: 'इस महीने', requiresApproval: 'स्वीकृति आवश्यक', activeRequisitions: 'सक्रिय रिक्विजिशन', departmentDistribution: 'विभाग वितरण', upcomingEvents: 'आगामी इवेंट्स', viewAnalytics: 'एनालिटिक्स देखें', quickActions: 'त्वरित कार्रवाई', recentActivity: 'हाल की गतिविधि', pendingTasks: 'लंबित कार्य', review: 'समीक्षा', start: 'शुरू करें', addEmployee: 'कर्मचारी जोड़ें', approveLeave: 'छुट्टी स्वीकृत करें', processPayroll: 'पेरोल प्रोसेस करें', postJob: 'जॉब पोस्ट करें', loading: 'डैशबोर्ड लोड हो रहा है...', eventType: { company: 'कंपनी', deadline: 'समयसीमा', training: 'प्रशिक्षण', payroll: 'पेरोल' }, event: { company: 'टीम एंगेजमेंट सत्र', deadline: 'परफॉर्मेंस समीक्षा समयसीमा', training: 'नए कर्मचारियों का ओरिएंटेशन', payroll: 'पेरोल प्रोसेसिंग' }, activity: { hire: { title: 'नया कर्मचारी जुड़ा', description: '{employee} {department} में शामिल हुए' }, leave: { title: 'छुट्टी अनुरोध लंबित', description: '{count} छुट्टी अनुरोध स्वीकृति के लिए लंबित हैं' }, review: { title: 'समीक्षा समयसीमा', description: 'इस सप्ताह {due} परफॉर्मेंस समीक्षा देय हैं' }, attendance: { title: 'उपस्थिति अलर्ट', description: 'आज {count} कर्मचारी देर से चेक-इन हुए' } }, task: { leavePending: '{count} छुट्टी अनुरोध लंबित हैं', timesheetPending: '{count} टाइमशीट्स स्वीकृति के लिए लंबित हैं', reviewPending: '{count} परफॉर्मेंस समीक्षाएं देय हैं' } },
  zh: { morning: '早上好', afternoon: '下午好', evening: '晚上好', subtitle: '这是您组织今天的动态', totalEmployees: '员工总数', attendanceRate: '出勤率', pendingLeaves: '待审批请假', openPositions: '开放职位', thisMonth: '本月', requiresApproval: '需要审批', activeRequisitions: '进行中的招聘需求', departmentDistribution: '部门分布', upcomingEvents: '即将到来的事件', viewAnalytics: '查看分析', quickActions: '快捷操作', recentActivity: '最近活动', pendingTasks: '待处理任务', review: '审核', start: '开始', addEmployee: '新增员工', approveLeave: '审批请假', processPayroll: '处理薪资', postJob: '发布职位', loading: '正在加载仪表盘...', eventType: { company: '公司', deadline: '截止日期', training: '培训', payroll: '薪资' }, event: { company: '团队参与活动', deadline: '绩效评审截止', training: '新员工入职培训', payroll: '薪资处理' }, activity: { hire: { title: '新员工加入', description: '{employee} 已加入 {department}' }, leave: { title: '请假申请待审批', description: '{count} 条请假申请等待审批' }, review: { title: '评审截止提醒', description: '本周有 {due} 项绩效评审到期' }, attendance: { title: '出勤提醒', description: '今天有 {count} 名员工迟到打卡' } }, task: { leavePending: '{count} 条请假申请待处理', timesheetPending: '{count} 份工时单待审批', reviewPending: '{count} 项绩效评审待处理' } },
  ja: { morning: 'おはようございます', afternoon: 'こんにちは', evening: 'こんばんは', subtitle: '本日の組織の状況です', totalEmployees: '総従業員数', attendanceRate: '出勤率', pendingLeaves: '承認待ち休暇', openPositions: '募集中ポジション', thisMonth: '今月', requiresApproval: '承認が必要', activeRequisitions: '進行中の採用要求', departmentDistribution: '部門分布', upcomingEvents: '今後の予定', viewAnalytics: '分析を見る', quickActions: 'クイックアクション', recentActivity: '最近の活動', pendingTasks: '保留タスク', review: '確認', start: '開始', addEmployee: '従業員追加', approveLeave: '休暇承認', processPayroll: '給与処理', postJob: '求人掲載', loading: 'ダッシュボードを読み込み中...', eventType: { company: '会社', deadline: '期限', training: '研修', payroll: '給与' }, event: { company: 'チームエンゲージメント', deadline: '評価期限', training: '新入社員オリエンテーション', payroll: '給与処理' }, activity: { hire: { title: '新しい従業員が入社', description: '{employee} が {department} に参加しました' }, leave: { title: '休暇申請が保留中', description: '{count} 件の休暇申請が承認待ちです' }, review: { title: '評価期限', description: '今週 {due} 件の評価が期限です' }, attendance: { title: '勤怠アラート', description: '本日 {count} 名が遅刻しました' } }, task: { leavePending: '{count} 件の休暇申請が保留中', timesheetPending: '{count} 件のタイムシートが承認待ち', reviewPending: '{count} 件の評価が未対応' } },
  ru: { morning: 'Доброе утро', afternoon: 'Добрый день', evening: 'Добрый вечер', subtitle: 'Вот что происходит в вашей организации сегодня', totalEmployees: 'Всего сотрудников', attendanceRate: 'Уровень посещаемости', pendingLeaves: 'Ожидающие отпуска', openPositions: 'Открытые вакансии', thisMonth: 'в этом месяце', requiresApproval: 'Требует одобрения', activeRequisitions: 'Активные заявки', departmentDistribution: 'Распределение по отделам', upcomingEvents: 'Предстоящие события', viewAnalytics: 'Посмотреть аналитику', quickActions: 'Быстрые действия', recentActivity: 'Последняя активность', pendingTasks: 'Ожидающие задачи', review: 'Проверить', start: 'Начать', addEmployee: 'Добавить сотрудника', approveLeave: 'Одобрить отпуск', processPayroll: 'Запустить зарплату', postJob: 'Опубликовать вакансию', loading: 'Загрузка дашборда...', eventType: { company: 'Компания', deadline: 'Срок', training: 'Обучение', payroll: 'Зарплата' }, event: { company: 'Командная сессия', deadline: 'Срок оценки эффективности', training: 'Ориентация новых сотрудников', payroll: 'Расчет зарплаты' }, activity: { hire: { title: 'Новый сотрудник присоединился', description: '{employee} присоединился к {department}' }, leave: { title: 'Запрос на отпуск ожидает', description: '{count} запросов на отпуск ожидают одобрения' }, review: { title: 'Срок оценки', description: '{due} оценок должны быть завершены на этой неделе' }, attendance: { title: 'Оповещение о посещаемости', description: '{count} сотрудников сегодня опоздали' } }, task: { leavePending: '{count} запросов на отпуск ожидают одобрения', timesheetPending: '{count} табелей ожидают одобрения', reviewPending: '{count} оценок эффективности ожидают выполнения' } },
} as const;

type SupportedLocale = keyof typeof dashboardDict;
const colorByType: Record<string, string> = {
  company: 'bg-emerald-100 text-emerald-700',
  deadline: 'bg-amber-100 text-amber-700',
  training: 'bg-purple-100 text-purple-700',
  payroll: 'bg-brand-100 text-brand-700',
  holiday: 'bg-rose-100 text-rose-700',
};

export default function HRMSDashboardPage() {
  const { locale } = useLocale();
  const localKey = (dashboardDict[locale as SupportedLocale] ? locale : 'en') as SupportedLocale;
  const txt = dashboardDict[localKey];
  const txtEn = dashboardDict.en;
  const interpolate = (template: string, params?: Record<string, string | number>) => {
    if (!params) return template;
    return Object.entries(params).reduce(
      (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
      template
    );
  };
  const getActivityText = (key: string, field: 'title' | 'description', params?: Record<string, string | number>) => {
    const fallback = txtEn.activity?.[key]?.[field] ?? key;
    const template = txt.activity?.[key]?.[field] ?? fallback;
    return interpolate(template, params);
  };
  const getTaskText = (key: string, params?: Record<string, string | number>) => {
    const normalizedKey = key === 'task.leave.pending'
      ? 'leavePending'
      : key === 'task.timesheet.pending'
        ? 'timesheetPending'
        : 'reviewPending';
    const fallback = txtEn.task?.[normalizedKey] ?? key;
    const template = txt.task?.[normalizedKey] ?? fallback;
    return interpolate(template, params);
  };

  const { fmt: fmtCurr, compact: compactCurr } = useCurrency();
  const [userRole, setUserRole] = useState<HrmsRole>('EMPLOYEE');
  const [userName, setUserName] = useState('User');
  const [currentEmployeeId, setCurrentEmployeeIdState] = useState<string | null>(null);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [profileBannerDismissed, setProfileBannerDismissed] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);

  // Resolve session from localStorage AFTER mount so server & initial client
  // render match (prevents Next.js hydration mismatch).
  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('hrms_session');
      if (raw) {
        const s = JSON.parse(raw);
        const r = (s.role as HrmsRole) ?? 'EMPLOYEE';
        const n = (s.name as string) ?? 'User';
        if (r !== userRole) setUserRole(r);
        if (n !== userName) setUserName(n);
      }
    } catch {}
    const cachedId = getCurrentEmployeeId();
    if (cachedId) setCurrentEmployeeIdState(cachedId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return txt.morning;
    if (hour < 17) return txt.afternoon;
    return txt.evening;
  }, [txt]);

  // Resolve current employee asynchronously only when we don't already have a
  // cached id. Org-wide roles (SUPER_ADMIN/HR_ADMIN/HR_MANAGER/PAYROLL_ADMIN)
  // don't need a personal id to render the dashboard, so we skip the lookup
  // for them entirely — this removes one source of post-login lag.
  useEffect(() => {
    const orgWide: HrmsRole[] = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN'];
    if (orgWide.includes(userRole)) return;
    if (currentEmployeeId) return;
    fetchCurrentEmployee().then((emp) => {
      if (emp?.id) setCurrentEmployeeIdState(emp.id);
    }).catch(() => {});
  }, [userRole, currentEmployeeId]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/hrms/dashboard`, { cache: 'no-store' });
        if (cancelled) return;
        if (!res.ok) {
          setData(getEmptyDashboardData(userRole));
          setIsLoading(false);
          return;
        }
        const payload: DashboardResponse = await res.json();
        if (cancelled) return;
        setData(payload);
      } catch {
        if (!cancelled) setData(getEmptyDashboardData(userRole));
      }
      if (!cancelled) setIsLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [userRole, currentEmployeeId]);

  if (!mounted || !data || isLoading) {
    return <DashboardSkeleton />;
  }

  const showSetupBanner = userRole === 'SUPER_ADMIN' && data.showSetupWizard === true && !bannerDismissed;

  async function dismissSetupBanner() {
    setBannerDismissed(true);
    try {
      await api.patch('/api/hrms/settings/company', { setupCompleted: true, updatedBy: 'banner-dismiss' });
    } catch { /* non-critical */ }
  }

  const setupBanner = showSetupBanner ? (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl w-full mb-4 sm:mb-5"
    >
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-600 to-teal-600 px-4 sm:px-5 py-4 shadow-md text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Wand2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">Complete your company setup</p>
            <p className="text-xs text-white/80 mt-0.5">Add your logo, brand colour and working hours to personalise the HRMS.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href="/hrms/setup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-brand-700 text-xs font-bold hover:bg-brand-50 transition-colors shadow-sm"
          >
            <Wand2 className="w-3.5 h-3.5" /> Complete Setup
          </Link>
          <button
            onClick={dismissSetupBanner}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      </div>
    </motion.div>
  ) : null;

  const showProfileBanner = userRole === 'EMPLOYEE' && data.profileIncomplete === true && !profileBannerDismissed;

  const profileBanner = showProfileBanner ? (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl w-full mb-4 sm:mb-5"
    >
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 sm:px-5 py-4 shadow-md text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">Your profile is incomplete</p>
            <p className="text-xs text-white/80 mt-0.5">Add your emergency contact and bank details to ensure smooth payroll processing.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href="/hrms/profile/setup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-amber-700 text-xs font-bold hover:bg-amber-50 transition-colors shadow-sm"
          >
            Complete Profile
          </Link>
          <button
            onClick={() => setProfileBannerDismissed(true)}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      </div>
    </motion.div>
  ) : null;

  const showDemoBanner = data.isDemo === true && !demoBannerDismissed;
  const demoBanner = showDemoBanner ? (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl w-full mb-4 sm:mb-5"
    >
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 sm:px-5 py-4 shadow-md text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">You’re exploring the demo — data is read-only</p>
            <p className="text-xs text-white/80 mt-0.5">Sign up for free to create your own company and start managing your workforce.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href={REGISTER_URL}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-violet-700 text-xs font-bold hover:bg-violet-50 transition-colors shadow-sm"
          >
            <Building2 className="w-3.5 h-3.5" /> Create Your Company
          </Link>
          <button
            onClick={() => setDemoBannerDismissed(true)}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      </div>
    </motion.div>
  ) : null;

  return (
    <>
      {demoBanner}
      {setupBanner}
      {profileBanner}
      <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-5 sm:mb-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-stone-900 break-words">{greeting}, {userName.split(' ')[0]}!</h1>
              <p className="text-stone-500 mt-1 flex items-start sm:items-center gap-2 text-sm sm:text-base">
                <Sparkles className="w-4 h-4 text-amber-500 mt-0.5 sm:mt-0 flex-shrink-0" />
                <span>{
                  userRole === 'EMPLOYEE'
                    ? "Here\u2019s your personal HR summary for today"
                    : userRole === 'MANAGER'
                      ? "Here\u2019s your team overview for today"
                      : txt.subtitle
                }</span>
            </p>
          </div>
          <span className="self-start px-3 py-1 bg-brand-100 text-brand-700 rounded-full text-xs sm:text-sm font-medium capitalize border border-brand-200/70 shadow-sm">
            {data.role.toLowerCase().replace('_', ' ')}
          </span>
        </div>
      </motion.div>

      {(() => {
        const isEmployeeView = userRole === 'EMPLOYEE';
        const isManagerView = userRole === 'MANAGER';
        const isPayrollAdmin = userRole === 'PAYROLL_ADMIN';
        const isHrRole = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(userRole);

        const headcountLabel = isEmployeeView ? (txt.myDepartment ?? 'My department') : isManagerView ? (txt.teamSize ?? 'Team size') : txt.totalEmployees;
        const headcountHref = isEmployeeView ? '/hrms/directory' : isManagerView ? '/hrms/team-dashboard' : '/hrms/employees';
        const attendanceLabel = isEmployeeView ? (txt.myAttendance ?? 'My attendance (MTD)') : isManagerView ? (txt.teamAttendance ?? 'Team attendance today') : txt.attendanceRate;
        const attendanceHref = isEmployeeView ? '/hrms/attendance/my' : '/hrms/attendance';
        const leavesLabel = isEmployeeView ? (txt.myPendingLeaves ?? 'My pending leaves') : isManagerView ? (txt.teamPendingLeaves ?? 'Team pending leaves') : txt.pendingLeaves;
        const leavesHref = isEmployeeView ? '/hrms/leave/my' : '/hrms/leave';

        // 4th stat card data
        const rs = data.recruitmentSummary as RecruitmentSummary | undefined;
        const ps = data.payrollSummary as PayrollSummary | undefined;
        const ts = data.teamSummary as TeamSummary | undefined;
        const lbs = data.leaveBalanceSummary as LeaveBalanceItem[] | undefined;
        const hasFourth = isHrRole || isPayrollAdmin || isManagerView || isEmployeeView;
        const fourthStatNode = (() => {
          if (isHrRole && rs !== undefined) return <StatCard title="Open Positions" value={rs.openPositions} change={`${rs.activeApplicants} active applicants`} trend="neutral" icon={<Briefcase className="w-5 h-5 text-white" />} color="purple" href="/hrms/settings/jobs" />;
          if (isPayrollAdmin && ps !== undefined) return <StatCard title="Net Pay (Last Run)" value={compactCurr(ps.netPay)} change={ps.lastRunName} trend="up" icon={<DollarSign className="w-5 h-5 text-white" />} color="emerald" href="/hrms/payroll" />;
          if (isManagerView && ts !== undefined) return <StatCard title="Team on Leave Today" value={ts.onLeaveToday} change={`of ${ts.membersTotal} members`} trend="neutral" icon={<UserMinus className="w-5 h-5 text-white" />} color="amber" href="/hrms/leave" />;
          if (isEmployeeView && lbs) {
            const totalAvail = lbs.reduce((s, b) => s + b.available, 0);
            return <StatCard title="Leave Available" value={Math.floor(totalAvail)} change="across all leave types" trend="up" icon={<CalendarDays className="w-5 h-5 text-white" />} color="purple" href="/hrms/leave/my" />;
          }
          return null;
        })();

        const gridCols = hasFourth && fourthStatNode ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

        return (
          <section className={`grid ${gridCols} gap-3 sm:gap-4 mb-6 sm:mb-8`}>
            <StatCard title={headcountLabel} value={data.stats.totalEmployees} change={`+${data.stats.newHires} ${txt.thisMonth}`} trend="up" icon={<Users className="w-5 h-5 text-white" />} color="brand" href={headcountHref} />
            <StatCard title={attendanceLabel} value={`${data.stats.attendanceRate}%`} change={isEmployeeView ? (txt.thisMonth ?? '') : '+2.3% vs last month'} trend="up" icon={<Clock className="w-5 h-5 text-white" />} color="emerald" href={attendanceHref} />
            <StatCard title={leavesLabel} value={data.stats.pendingLeaves} change={txt.requiresApproval} trend="neutral" icon={<CalendarDays className="w-5 h-5 text-white" />} color="amber" href={leavesHref} />
            {fourthStatNode}
          </section>
        );
      })()}


      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
        <div className="xl:col-span-2 space-y-4 sm:space-y-6 min-w-0 order-2 xl:order-1">

          {/* ── PAYROLL_ADMIN: Payroll run summary ─────────────────────────── */}
          {userRole === 'PAYROLL_ADMIN' && (() => {
            const ps = data.payrollSummary as PayrollSummary | undefined;
            if (!ps) return <DashboardEmpty icon={<Receipt className="w-5 h-5" />} title="No payroll runs yet" description="Process your first payroll to see summary here." actionHref="/hrms/payroll" actionLabel="Go to Payroll" />;
            const statusColor: Record<string, string> = { DISBURSED: 'text-emerald-600 bg-emerald-50 border-emerald-200', PROCESSING: 'text-amber-600 bg-amber-50 border-amber-200', DRAFT: 'text-stone-600 bg-stone-50 border-stone-200' };
            const sc = statusColor[ps.lastRunStatus] ?? statusColor.DRAFT;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm"><Receipt className="w-4 h-4" /></span>
                    Last Payroll Run
                  </h3>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${sc}`}>{ps.lastRunStatus}</span>
                </div>
                <p className="text-sm font-medium text-stone-700 mb-4">{ps.lastRunName} · {ps.employeeCount} employees</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Gross Pay', value: compactCurr(ps.gross), color: 'text-brand-700' },
                    { label: 'Deductions', value: compactCurr(ps.deductions), color: 'text-rose-600' },
                    { label: 'Net Pay', value: compactCurr(ps.netPay), color: 'text-emerald-700' },
                  ].map(m => (
                    <div key={m.label} className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-center">
                      <p className={`text-lg sm:text-xl font-extrabold ${m.color}`}>{m.value}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5 font-medium">{m.label}</p>
                    </div>
                  ))}
                </div>
                <Link href="/hrms/payroll" className="mt-4 inline-flex items-center gap-1 text-sm text-brand-600 font-medium hover:underline">View all payroll runs <ChevronRight className="w-4 h-4" /></Link>
              </div>
            );
          })()}

          {/* ── PAYROLL_ADMIN: Compliance checklist ─────────────────────── */}
          {userRole === 'PAYROLL_ADMIN' && (() => {
            const ps2 = data.payrollSummary as PayrollSummary | undefined;
            const checks = [
              { label: 'Payroll run processed', done: !!ps2, href: '/hrms/payroll' },
              { label: 'Disbursement completed', done: ps2?.lastRunStatus === 'DISBURSED', href: '/hrms/payroll' },
              { label: 'Active employees on payroll', done: data.stats.totalEmployees > 0, href: '/hrms/employees' },
              { label: 'Salary structures configured', done: data.stats.totalEmployees > 0, href: '/hrms/compensation' },
            ];
            const doneCount = checks.filter(c => c.done).length;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-sm"><CheckCircle2 className="w-4 h-4" /></span>
                    Payroll Compliance
                  </h3>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${doneCount === checks.length ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {doneCount}/{checks.length} complete
                  </span>
                </div>
                <div className="space-y-2">
                  {checks.map(c => (
                    <Link key={c.label} href={c.href} className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100 hover:bg-stone-100 hover:border-stone-200 transition-colors">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${c.done ? 'bg-emerald-100 border border-emerald-300' : 'bg-amber-100 border border-amber-300'}`}>
                        {c.done
                          ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          : <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        }
                      </div>
                      <span className="text-sm text-stone-700 flex-1">{c.label}</span>
                      <ChevronRight className="w-4 h-4 text-stone-400 flex-shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── MANAGER: Team status ────────────────────────────────────────── */}
          {userRole === 'MANAGER' && (() => {
            const ts = data.teamSummary as TeamSummary | undefined;
            if (!ts) return null;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2 mb-5">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm"><BarChart3 className="w-4 h-4" /></span>
                  Team Overview
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'On Leave Today', value: ts.onLeaveToday, icon: <UserMinus className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50 border-amber-200' },
                    { label: 'Avg Rating', value: ts.avgPerformanceRating > 0 ? `${ts.avgPerformanceRating}/5` : '—', icon: <Star className="w-4 h-4 text-violet-600" />, bg: 'bg-violet-50 border-violet-200' },
                    { label: 'Open Goals', value: ts.pendingGoals, icon: <Target className="w-4 h-4 text-brand-600" />, bg: 'bg-brand-50 border-brand-200' },
                  ].map(m => (
                    <div key={m.label} className={`rounded-xl border p-4 flex flex-col items-center gap-2 ${m.bg}`}>
                      <div className="w-9 h-9 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-sm">{m.icon}</div>
                      <p className="text-2xl font-extrabold text-stone-900">{m.value}</p>
                      <p className="text-xs text-stone-600 font-medium text-center">{m.label}</p>
                    </div>
                  ))}
                </div>
                {ts.membersTotal > 0 && (
                  <div className="mt-4 p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-stone-700">Team capacity today</span>
                      <span className="text-xs text-stone-500">{ts.membersTotal - ts.onLeaveToday} of {ts.membersTotal} available</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${Math.round(((ts.membersTotal - ts.onLeaveToday) / Math.max(ts.membersTotal, 1)) * 100)}%` }} />
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-[11px] text-stone-500">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />Available: {ts.membersTotal - ts.onLeaveToday}</span>
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-stone-300 inline-block" />On leave: {ts.onLeaveToday}</span>
                    </div>
                  </div>
                )}
                <Link href="/hrms/team-dashboard" className="mt-4 inline-flex items-center gap-1 text-sm text-brand-600 font-medium hover:underline">View team dashboard <ChevronRight className="w-4 h-4" /></Link>
              </div>
            );
          })()}

          {/* ── EMPLOYEE: Leave balance ─────────────────────────────────────── */}
          {userRole === 'EMPLOYEE' && (() => {
            const lbs = data.leaveBalanceSummary as LeaveBalanceItem[] | undefined;
            const slip = data.lastPayslip as LastPayslip | null | undefined;
            const tasksLeft = data.onboardingTasksLeft;
            const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm"><PieChart className="w-4 h-4" /></span>
                    My Leave Balance
                  </h3>
                  <Link href="/hrms/leave/my" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">View leaves <ChevronRight className="w-4 h-4" /></Link>
                </div>
                {lbs && lbs.length > 0 ? (
                  <div className="space-y-3">
                    {lbs.map((b) => {
                      const pct = b.total > 0 ? Math.round((b.used / b.total) * 100) : 0;
                      const barColor = pct > 80 ? 'bg-rose-500' : pct > 50 ? 'bg-amber-500' : 'bg-emerald-500';
                      return (
                        <div key={b.typeCode}>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="font-medium text-stone-700">{b.typeName}</span>
                            <span className="text-stone-500">{b.available} of {b.total} days remaining</span>
                          </div>
                          <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <DashboardEmpty icon={<CalendarDays className="w-5 h-5" />} title="No leave balances" description="Your HR team will allocate leave balances for this year." compact />
                )}
                {/* Last payslip mini card */}
                {slip && (
                  <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center"><Wallet className="w-4 h-4 text-emerald-700" /></div>
                      <div>
                        <p className="text-xs text-stone-500 font-medium">Last Payslip · {months[slip.month - 1]} {slip.year}</p>
                        <p className="text-base font-extrabold text-emerald-800">{fmtCurr(slip.netPay)} <span className="text-xs font-normal text-stone-500">net pay</span></p>
                      </div>
                    </div>
                    <Link href="/hrms/payslips" className="text-xs font-semibold text-brand-600 hover:underline">Download</Link>
                  </div>
                )}
                {/* Onboarding tasks */}
                {typeof tasksLeft === 'number' && tasksLeft > 0 && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center"><ListTodo className="w-4 h-4 text-amber-700" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-amber-800">{tasksLeft} onboarding task{tasksLeft > 1 ? 's' : ''} remaining</p>
                      <p className="text-xs text-amber-700">Complete your onboarding checklist</p>
                    </div>
                    <Link href="/hrms/onboarding" className="text-xs font-semibold text-brand-600 hover:underline flex-shrink-0">View</Link>
                  </div>
                )}
                {(() => {
                  const trainingEvts = data.events.filter(e => e.type === 'training').slice(0, 2);
                  if (trainingEvts.length === 0) return null;
                  return (
                    <div className="mt-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Upcoming Training</p>
                      <div className="space-y-2">
                        {trainingEvts.map(ev => (
                          <div key={ev.id} className="flex items-center gap-3 rounded-xl bg-purple-50 border border-purple-200 p-3">
                            <div className="w-9 h-9 rounded-lg bg-purple-100 border border-purple-200 flex items-center justify-center flex-shrink-0">
                              <Award className="w-4 h-4 text-purple-700" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-stone-900 truncate">{ev.title}</p>
                              <p className="text-xs text-stone-500">{ev.month} {ev.date} · {ev.time}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* ── RECRUITER: Hiring pipeline ───────────────────────────────── */}
          {userRole === 'RECRUITER' && (() => {
            const rs = data.recruitmentSummary as RecruitmentSummary | undefined;
            const pipelineStages = [
              { label: 'Open Positions', value: rs?.openPositions ?? 0, color: 'bg-violet-500', bg: 'bg-violet-50 border-violet-200', icon: <Briefcase className="w-4 h-4 text-violet-600" /> },
              { label: 'Active Candidates', value: rs?.activeApplicants ?? 0, color: 'bg-brand-500', bg: 'bg-brand-50 border-brand-200', icon: <UserCheck className="w-4 h-4 text-brand-600" /> },
              { label: 'Interviews This Week', value: rs?.interviewsThisWeek ?? 0, color: 'bg-emerald-500', bg: 'bg-emerald-50 border-emerald-200', icon: <CalendarDays className="w-4 h-4 text-emerald-600" /> },
            ];
            const maxVal = Math.max(...pipelineStages.map(s => s.value), 1);
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-600 text-white flex items-center justify-center shadow-sm"><Briefcase className="w-4 h-4" /></span>
                    Hiring Pipeline
                  </h3>
                  <Link href="/hrms/recruitment" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">View all <ChevronRight className="w-4 h-4" /></Link>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-5">
                  {pipelineStages.map(s => (
                    <div key={s.label} className={`rounded-xl border p-3 sm:p-4 flex flex-col items-center gap-2 text-center ${s.bg}`}>
                      <div className="w-9 h-9 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-sm">{s.icon}</div>
                      <p className="text-2xl font-extrabold text-stone-900">{s.value}</p>
                      <p className="text-[11px] font-medium text-stone-600 leading-tight">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2.5 mb-4">
                  {pipelineStages.map(s => (
                    <div key={s.label} className="flex items-center gap-3">
                      <span className="text-xs text-stone-500 w-32 sm:w-36 flex-shrink-0 truncate">{s.label}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-stone-100 overflow-hidden">
                        <div className={`h-full rounded-full ${s.color} transition-all duration-500`} style={{ width: `${Math.round((s.value / maxVal) * 100)}%` }} />
                      </div>
                      <span className="text-sm font-bold text-stone-900 w-6 text-right flex-shrink-0">{s.value}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Requisitions', href: '/hrms/recruitment/requisitions' },
                    { label: 'Candidates', href: '/hrms/recruitment/candidates' },
                    { label: 'Interviews', href: '/hrms/recruitment/interviews' },
                  ].map(l => (
                    <Link key={l.href} href={l.href} className="px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors">
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── HR / SUPER_ADMIN: Recruitment snapshot (below dept dist) ──── */}
          {['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(userRole) && (() => {
            const rs = data.recruitmentSummary as RecruitmentSummary | undefined;
            if (!rs) return null;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm"><Briefcase className="w-4 h-4" /></span>
                    Recruitment Snapshot
                  </h3>
                  <Link href="/hrms/settings/jobs" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">View jobs <ChevronRight className="w-4 h-4" /></Link>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Open Positions', value: rs.openPositions, icon: <Briefcase className="w-4 h-4 text-violet-600" />, bg: 'bg-violet-50 border-violet-200' },
                    { label: 'Active Applicants', value: rs.activeApplicants, icon: <UserCheck className="w-4 h-4 text-brand-600" />, bg: 'bg-brand-50 border-brand-200' },
                    { label: 'Interviews This Week', value: rs.interviewsThisWeek, icon: <CalendarDays className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50 border-emerald-200' },
                  ].map(m => (
                    <div key={m.label} className={`rounded-xl border p-4 flex flex-col items-center gap-2 ${m.bg}`}>
                      <div className="w-9 h-9 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-sm">{m.icon}</div>
                      <p className="text-2xl font-extrabold text-stone-900">{m.value}</p>
                      <p className="text-xs text-stone-600 font-medium text-center">{m.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── Dept Distribution (HR/SUPER_ADMIN only) ───────────────────── */}
          {['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(userRole) && (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300 min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-brand-600 text-white flex items-center justify-center shadow-sm">
                  <Users className="w-4 h-4" />
                </span>
                {txt.departmentDistribution}
              </h3>
              {(hasHrmsPermission(userRole, 'VIEW_HR_ANALYTICS') || hasHrmsPermission(userRole, 'VIEW_ANALYTICS')) && (
                <Link href="/hrms/analytics" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">
                  {txt.viewAnalytics} <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </div>
            {data.departments.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3">
                {data.departments.map((dept) => {
                  const deptStyle = getDepartmentStyle(dept.name);
                  return (
                    <div
                      key={dept.name}
                      title={dept.name}
                      className={`p-4 rounded-xl border min-w-0 transition-all duration-300 hover:scale-[1.02] hover:shadow-md ${deptStyle.bg} ${deptStyle.border} ${deptStyle.hoverBg}`}
                    >
                      <div className={`w-10 h-10 rounded-lg ${deptStyle.iconBg} ${deptStyle.iconColor} flex items-center justify-center mb-3`}>
                        {deptStyle.icon}
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 leading-none">{dept.count}</div>
                      <div className={`mt-1.5 text-xs sm:text-sm font-medium leading-tight line-clamp-2 break-words ${deptStyle.text}`}>{dept.name}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <DashboardEmpty icon={<Users className="w-5 h-5" />} title="No departments yet" description="Create your first department to see workforce distribution." actionHref="/hrms/departments" actionLabel="Add department" />
            )}
          </div>
          )}

          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-teal-500 text-white flex items-center justify-center shadow-sm">
                <CalendarDays className="w-4 h-4" />
              </span>
              {txt.upcomingEvents}
            </h3>
            {data.events.length > 0 ? (
              <div className="space-y-3">
                {data.events.map((event) => (
                  <div key={event.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 rounded-xl hover:bg-stone-50 transition-colors border border-transparent hover:border-stone-200">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-brand-100 to-brand-50 flex flex-col items-center justify-center border border-brand-200/80 flex-shrink-0 shadow-sm">
                      <span className="text-[10px] sm:text-xs font-bold text-brand-600 uppercase tracking-wide">{event.month}</span>
                      <span className="text-lg sm:text-xl font-extrabold text-brand-700 leading-none mt-0.5">{event.date}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-stone-900 break-words">{txt.event?.[event.type] ?? event.title}</h4>
                      <p className="text-sm text-stone-500">{event.time}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium self-start sm:self-auto ${colorByType[event.type] ?? 'bg-stone-100 text-stone-700'}`}>
                      {txt.eventType?.[event.type] ?? event.type}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <DashboardEmpty icon={<CalendarDays className="w-5 h-5" />} title="No upcoming events" description="Holidays and training programs will show up here when scheduled." />
            )}
          </div>
        </div>

        <div className="space-y-4 sm:space-y-6 min-w-0">
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </span>
              {txt.quickActions}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
              {(() => {
                const renderEmpty = (
                  <DashboardEmpty
                    icon={<Sparkles className="w-5 h-5" />}
                    title="No quick actions"
                    description="Your role doesn’t have any quick actions wired up."
                    compact
                  />
                );
                // Build a per-role quick-action matrix gated by permissions so
                // each persona sees only actions they can actually perform.
                const actions: React.ReactNode[] = [];
                if (hasHrmsPermission(userRole, 'CREATE_EMPLOYEE')) {
                  actions.push(
                    <QuickActionButton key="add-emp" href="/hrms/employees/new" icon={<UserPlus className="w-5 h-5" />} label={txt.addEmployee} color="brand" />
                  );
                }
                if (hasHrmsPermission(userRole, 'APPROVE_LEAVE')) {
                  actions.push(
                    <QuickActionButton key="approve-leave" href="/hrms/leave" icon={<CalendarDays className="w-5 h-5" />} label={txt.approveLeave} color="amber" />
                  );
                }
                if (hasHrmsPermission(userRole, 'PROCESS_PAYROLL')) {
                  actions.push(
                    <QuickActionButton key="process-payroll" href="/hrms/payroll/process" icon={<Wallet className="w-5 h-5" />} label={txt.processPayroll} color="emerald" />
                  );
                }
                if (hasHrmsPermission(userRole, 'APPROVE_TIMESHEET')) {
                  actions.push(
                    <QuickActionButton key="approve-ts" href="/hrms/timesheets" icon={<FileText className="w-5 h-5" />} label={txt.approveTimesheet ?? 'Approve timesheets'} color="purple" />
                  );
                }
                if (hasHrmsPermission(userRole, 'APPLY_LEAVE')) {
                  actions.push(
                    <QuickActionButton key="apply-leave" href="/hrms/leave/my" icon={<CalendarDays className="w-5 h-5" />} label={txt.applyLeave ?? 'Apply for leave'} color="amber" />
                  );
                }
                if (hasHrmsPermission(userRole, 'SUBMIT_TIMESHEET')) {
                  actions.push(
                    <QuickActionButton key="submit-ts" href="/hrms/timesheets/my" icon={<FileText className="w-5 h-5" />} label={txt.submitTimesheet ?? 'Submit timesheet'} color="brand" />
                  );
                }
                if (hasHrmsPermission(userRole, 'VIEW_OWN_PAYSLIPS')) {
                  actions.push(
                    <QuickActionButton key="my-payslips" href="/hrms/payslips" icon={<Wallet className="w-5 h-5" />} label={txt.viewPayslips ?? 'View payslips'} color="emerald" />
                  );
                }
                const sliced = actions.slice(0, 4);
                if (sliced.length === 0) return renderEmpty;
                return sliced;
              })()}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                <Award className="w-4 h-4" />
              </span>
              {txt.recentActivity}
            </h3>
            {data.activities.length > 0 ? (
              <div className="space-y-3">
                {data.activities.map((activity) => {
                  const activityStyle = getActivityStyle(activity.type, activity.status);
                  return (
                    <div key={activity.id} className="flex gap-3 rounded-xl p-3 -mx-2 hover:bg-stone-50 transition-all duration-200 border border-transparent hover:border-stone-100">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${activityStyle.bg} ${activityStyle.border} shadow-sm`}>
                        {activityStyle.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-stone-900">{getActivityText(activity.titleKey.replace('activity.', '').replace('.title', ''), 'title', activity.params)}</p>
                          <span className="text-[10px] text-stone-400 whitespace-nowrap">{activity.time}</span>
                        </div>
                        <p className="text-xs text-stone-500 break-words mt-0.5">{getActivityText(activity.descriptionKey.replace('activity.', '').replace('.description', ''), 'description', activity.params)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <DashboardEmpty icon={<Inbox className="w-5 h-5" />} title="All quiet" description="No recent HR activity in the last 24 hours." compact />
            )}
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-4 sm:p-6 border border-amber-200/80 ring-1 ring-inset ring-amber-100 shadow-sm hover:shadow-[0_10px_24px_rgba(245,158,11,0.18)] hover:ring-amber-300 transition-all duration-300">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-8 h-8 rounded-lg bg-white border border-amber-200 flex items-center justify-center shadow-sm">
                <AlertCircle className="w-4 h-4 text-amber-600" />
              </span>
              <h3 className="text-base sm:text-lg font-semibold text-stone-900">{txt.pendingTasks}</h3>
            </div>
            {data.quickTasks.length > 0 ? (
              <div className="space-y-3">
                {data.quickTasks.map((task) => {
                  const ctaLabel = task.ctaLabel === 'Start' ? txt.start : txt.review;
                  return (
                    <div key={task.id} className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-amber-200/70 hover:shadow-sm transition-shadow">
                      <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex-shrink-0 shadow-sm" />
                      <span className="flex-1 text-sm text-stone-700 break-words leading-snug">{getTaskText(task.titleKey, task.params)}</span>
                      <Link href={task.href} className="text-xs sm:text-sm font-semibold text-brand-600 hover:text-brand-800 whitespace-nowrap transition-colors bg-brand-50 hover:bg-brand-100 px-2.5 py-1 rounded-lg">
                        {ctaLabel}
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-emerald-200/70">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                  <Award className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900">You’re all caught up</p>
                  <p className="text-xs text-stone-500">No pending approvals or reviews right now.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
    </>
  );
}

function DashboardEmpty({
  icon, title, description, actionHref, actionLabel, compact,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-stone-200 bg-stone-50/40 ${compact ? 'py-6 px-4' : 'py-10 px-6'}`}>
      <div className="w-11 h-11 rounded-xl bg-white border border-stone-200 text-stone-500 flex items-center justify-center mb-3 shadow-sm">
        {icon}
      </div>
      <p className="text-sm font-semibold text-stone-800">{title}</p>
      <p className="text-xs text-stone-500 mt-1 max-w-xs">{description}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-700 transition-colors">
          {actionLabel} <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

function StatCard({
  title, value, change, trend, icon, color, href
}: {
  title: string;
  value: string | number;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  color: 'brand' | 'emerald' | 'amber' | 'purple';
  href: string;
}) {
  const colorClasses = {
    brand: 'from-brand-500 to-brand-600',
    emerald: 'from-emerald-500 to-emerald-600',
    amber: 'from-amber-500 to-amber-600',
    purple: 'from-purple-500 to-purple-600',
  };

  return (
    <Link href={href} className="group block min-w-0">
      <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.2 }} className="relative overflow-hidden bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/80 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-md hover:border-stone-300 hover:ring-brand-200/60 transition-all h-full">
        <div className={`pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl opacity-30 bg-gradient-to-br ${colorClasses[color]} group-hover:opacity-50 transition-opacity`} />
        <div className="relative">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 break-words">{title}</p>
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center shadow-sm flex-shrink-0`}>{icon}</div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl sm:text-[26px] font-extrabold text-stone-900 leading-none break-all">{value}</h3>
            {trend !== 'neutral' && (
              <span className={`inline-flex items-center gap-0.5 text-xs font-bold ${trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-1.5 break-words">{change}</p>
        </div>
      </motion.div>
    </Link>
  );
}

function getDepartmentStyle(deptName: string) {
  const styles: Record<string, {
    icon: React.ReactNode;
    bg: string;
    border: string;
    hoverBg: string;
    iconBg: string;
    iconColor: string;
    text: string;
  }> = {
    'Engineering': {
      icon: <Code className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-brand-50/80 to-teal-50/80',
      border: 'border-brand-200/60',
      hoverBg: 'hover:bg-brand-100/50',
      iconBg: 'bg-gradient-to-br from-brand-500 to-teal-600',
      iconColor: 'text-white',
      text: 'text-brand-700',
    },
    'Product': {
      icon: <Lightbulb className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-violet-50/80 to-fuchsia-50/80',
      border: 'border-violet-200/60',
      hoverBg: 'hover:bg-violet-100/50',
      iconBg: 'bg-gradient-to-br from-violet-500 to-fuchsia-600',
      iconColor: 'text-white',
      text: 'text-violet-700',
    },
    'Design': {
      icon: <Palette className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-pink-50/80 to-rose-50/80',
      border: 'border-pink-200/60',
      hoverBg: 'hover:bg-pink-100/50',
      iconBg: 'bg-gradient-to-br from-pink-500 to-rose-600',
      iconColor: 'text-white',
      text: 'text-pink-700',
    },
    'Sales': {
      icon: <TrendingUp className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-amber-50/80 to-orange-50/80',
      border: 'border-amber-200/60',
      hoverBg: 'hover:bg-amber-100/50',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600',
      iconColor: 'text-white',
      text: 'text-amber-700',
    },
    'Marketing': {
      icon: <Megaphone className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-emerald-50/80 to-green-50/80',
      border: 'border-emerald-200/60',
      hoverBg: 'hover:bg-emerald-100/50',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-green-600',
      iconColor: 'text-white',
      text: 'text-emerald-700',
    },
    'Customer Success': {
      icon: <Headphones className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-sky-50/80 to-indigo-50/80',
      border: 'border-sky-200/60',
      hoverBg: 'hover:bg-sky-100/50',
      iconBg: 'bg-gradient-to-br from-sky-500 to-indigo-600',
      iconColor: 'text-white',
      text: 'text-sky-700',
    },
    'People & HR': {
      icon: <HeartHandshake className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-stone-50/80 to-stone-100/80',
      border: 'border-stone-200/60',
      hoverBg: 'hover:bg-stone-100/50',
      iconBg: 'bg-gradient-to-br from-stone-500 to-stone-700',
      iconColor: 'text-white',
      text: 'text-stone-700',
    },
    'Finance': {
      icon: <Landmark className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-indigo-50/80 to-purple-50/80',
      border: 'border-indigo-200/60',
      hoverBg: 'hover:bg-indigo-100/50',
      iconBg: 'bg-gradient-to-br from-indigo-500 to-purple-600',
      iconColor: 'text-white',
      text: 'text-indigo-700',
    },
  };

  return styles[deptName] || {
    icon: <Users className="w-5 h-5" />,
    bg: 'bg-stone-50',
    border: 'border-stone-200',
    hoverBg: 'hover:bg-stone-100',
    iconBg: 'bg-stone-500',
    iconColor: 'text-white',
    text: 'text-stone-700',
  };
}

function getActivityStyle(type: string, status: string) {
  const styles: Record<string, { icon: React.ReactNode; bg: string; border: string }> = {
    hire: {
      icon: <UserCheck className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-gradient-to-br from-emerald-50 to-teal-50',
      border: 'border-emerald-200/60',
    },
    leave: {
      icon: <CalendarDays className="w-5 h-5 text-amber-600" />,
      bg: 'bg-gradient-to-br from-amber-50 to-orange-50',
      border: 'border-amber-200/60',
    },
    review: {
      icon: <Award className="w-5 h-5 text-purple-600" />,
      bg: 'bg-gradient-to-br from-purple-50 to-fuchsia-50',
      border: 'border-purple-200/60',
    },
    attendance: {
      icon: <Clock className="w-5 h-5 text-sky-600" />,
      bg: 'bg-gradient-to-br from-sky-50 to-blue-50',
      border: 'border-sky-200/60',
    },
    task: {
      icon: <FileText className="w-5 h-5 text-stone-600" />,
      bg: 'bg-gradient-to-br from-stone-50 to-stone-100',
      border: 'border-stone-200/60',
    },
  };

  // Override based on status for additional emphasis
  if (status === 'success') {
    return styles.hire;
  }
  if (status === 'warning') {
    return styles.review;
  }
  if (status === 'pending') {
    return styles.leave;
  }

  return styles[type] || styles.task;
}

function QuickActionButton({
  href, icon, label, color
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  color: 'brand' | 'emerald' | 'amber' | 'purple';
}) {
  // Uniform white card + colored icon-disc. Every action has identical
  // height, padding, icon size and typography so the column reads as one
  // cohesive set regardless of accent color.
  const discClasses: Record<'brand' | 'emerald' | 'amber' | 'purple', string> = {
    brand: 'bg-gradient-to-br from-brand-500 to-teal-600 shadow-brand-500/30',
    emerald: 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-emerald-500/30',
    amber: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/30',
    purple: 'bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-violet-500/30',
  } as const;

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-white shadow-sm hover:shadow-md hover:border-stone-300 hover:-translate-y-0.5 transition-all duration-200"
    >
      <span className={`w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-md flex-shrink-0 ${discClasses[color]}`}>
        {icon}
      </span>
      <span className="flex-1 min-w-0 text-sm font-semibold text-stone-900 truncate">{label}</span>
      <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-stone-700 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
    </Link>
  );
}
