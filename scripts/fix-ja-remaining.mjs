/**
 * Fix remaining Japanese translation keys in ATS translations file.
 * Uses direct string replacement for reliability.
 */
import fs from 'fs';

const fp = 'ats/src/lib/translations.ts';
let content = fs.readFileSync(fp, 'utf-8');

const replacements = [
  // Resources section
  ["'resources.badge': 'Blog & Guides'", "'resources.badge': 'ブログとガイド'"],
  ["'resources.title': 'Insights for Better Hiring'", "'resources.title': 'より良い採用のためのインサイト'"],
  ["'resources.subtitle': 'Guides, case studies, and expert insights to level up your recruitment strategy.'", "'resources.subtitle': '採用戦略を強化するガイド、事例、専門家インサイト。'"],
  ["'resources.searchPlaceholder': 'Search articles, guides and resources...'", "'resources.searchPlaceholder': '記事、ガイド、リソースを検索…'"],
  ["'resources.featuredTitle': 'Featured Resources'", "'resources.featuredTitle': '注目のリソース'"],
  ["'resources.featuredDesc': 'Hand-picked to help you hire better'", "'resources.featuredDesc': '採用向上のための厳選コンテンツ'"],
  ["'resources.latestTitle': 'Latest Articles'", "'resources.latestTitle': '最新記事'"],
  ["'resources.viewAll': 'View All'", "'resources.viewAll': 'すべて表示'"],
  ["'resources.readMore': 'Read More'", "'resources.readMore': '続きを読む'"],
  ["'resources.minRead': 'min read'", "'resources.minRead': '分で読了'"],
  ["'resources.minWatch': 'min watch'", "'resources.minWatch': '分で視聴'"],
  ["'resources.catAll': 'All'", "'resources.catAll': 'すべて'"],
  ["'resources.catBestPractices': 'Best Practices'", "'resources.catBestPractices': 'ベストプラクティス'"],
  ["'resources.catUpdates': 'Product Updates'", "'resources.catUpdates': '製品アップデート'"],
  ["'resources.catCaseStudies': 'Case Studies'", "'resources.catCaseStudies': '事例紹介'"],
  ["'resources.catInsights': 'Industry Insights'", "'resources.catInsights': '業界インサイト'"],
  ["'resources.catGuides': 'Guides'", "'resources.catGuides': 'ガイド'"],
  ["'resources.catTemplates': 'Templates'", "'resources.catTemplates': 'テンプレート'"],
  ["'resources.subscribeTitle': 'Stay Ahead of the Curve'", "'resources.subscribeTitle': '常に最新情報を'"],
  ["'resources.subscribeDesc': 'Get our weekly hiring insights, product updates, and tips.'", "'resources.subscribeDesc': '毎週の採用インサイト、製品アップデート、ヒントをお届けします。'"],
  ["'resources.subscribePlaceholder': 'Enter your email'", "'resources.subscribePlaceholder': 'メールアドレスを入力'"],
  ["'resources.subscribeBtn': 'Subscribe'", "'resources.subscribeBtn': '購読する'"],
  ["'resources.noSpam': 'No spam. Unsubscribe anytime.'", "'resources.noSpam': 'スパムなし。いつでも解除可能。'"],
  ["'resources.ctaTitle': 'Ready to Transform Your Hiring?'", "'resources.ctaTitle': '採用プロセスを変革しませんか？'"],
  ["'resources.ctaSubtitle': 'Start hiring smarter with DevLumiq Suite today.'", "'resources.ctaSubtitle': '今すぐDevLumiq Suiteでスマート採用を始めましょう。'"],
  ["'resources.noArticles': 'No articles in this category yet.'", "'resources.noArticles': 'このカテゴリにはまだ記事がありません。'"],
  ["'resources.viewAllArticles': 'View all articles'", "'resources.viewAllArticles': 'すべての記事を見る'"],
  ["'resources.typesBlog': 'Blog'", "'resources.typesBlog': 'ブログ'"],
  ["'resources.typesGuides': 'Guides'", "'resources.typesGuides': 'ガイド'"],
  ["'resources.typesWebinars': 'Webinars'", "'resources.typesWebinars': 'ウェビナー'"],
  ["'resources.typesPodcasts': 'Podcasts'", "'resources.typesPodcasts': 'ポッドキャスト'"],
  ["'resources.typesTemplates': 'Templates'", "'resources.typesTemplates': 'テンプレート'"],

  // Candidates
  ["'candidates.actions': 'Actions'", "'candidates.actions': 'アクション'"],
  ["'candidates.exportExcelSuccess': 'Export complete'", "'candidates.exportExcelSuccess': 'エクスポート完了'"],
  ["'candidates.exportExcelDone': 'candidates.xlsx downloaded.'", "'candidates.exportExcelDone': 'candidates.xlsx をダウンロードしました。'"],
  ["'candidates.exportPDFDone': 'candidates.pdf downloaded.'", "'candidates.exportPDFDone': 'candidates.pdf をダウンロードしました。'"],
  ["'candidates.addedToPipeline': 'added to pipeline.'", "'candidates.addedToPipeline': 'パイプラインに追加しました。'"],
  ["'candidates.actions.whatsApp': 'WhatsApp'", "'candidates.actions.whatsApp': 'WhatsApp'"],
  ["'candidates.actions.linkedIn': 'LinkedIn'", "'candidates.actions.linkedIn': 'LinkedIn'"],
  ["'candidates.status.applied': 'Applied'", "'candidates.status.applied': '応募済み'"],
  ["'candidates.status.screening': 'Screening'", "'candidates.status.screening': 'スクリーニング中'"],
  ["'candidates.status.interview': 'Interview'", "'candidates.status.interview': '面接'"],
  ["'candidates.status.offer': 'Offer'", "'candidates.status.offer': 'オファー'"],
  ["'candidates.status.hired': 'Hired'", "'candidates.status.hired': '採用'"],
  ["'candidates.status.joined': 'Joined'", "'candidates.status.joined': '入社済み'"],
  ["'candidates.status.rejected': 'Rejected'", "'candidates.status.rejected': '不採用'"],
  ["'candidates.status.dropped': 'Dropped'", "'candidates.status.dropped': '辞退'"],

  // Customers
  ["'customers.cs2.industry': 'SaaS'", "'customers.cs2.industry': 'SaaS'"],
  ["'customers.trust.g2sub': 'Next.js · Prisma'", "'customers.trust.g2sub': 'Next.js · Prisma'"],
  ["'customers.trust.capterrasub': 'Next.js · TypeScript · Prisma'", "'customers.trust.capterrasub': 'Next.js · TypeScript · Prisma'"],

  // Enterprise
  ["'enterprise.stat2': '99.9%'", "'enterprise.stat2': '99.9%'"],
  ["'enterprise.sec3.title': 'ISO 27001'", "'enterprise.sec3.title': 'ISO 27001'"],
  ["'enterprise.compare.us': 'DevLumiq Suite'", "'enterprise.compare.us': 'DevLumiq Suite'"],

  // Audit Log
  ["'auditLog.accessRestricted': 'Access Restricted'", "'auditLog.accessRestricted': 'アクセス制限'"],
  ["'auditLog.accessRestrictedDesc': 'Only Administrators can view audit logs.'", "'auditLog.accessRestrictedDesc': '監査ログは管理者のみ閲覧できます。'"],
  ["'auditLog.allActions': 'All Actions'", "'auditLog.allActions': 'すべてのアクション'"],
  ["'auditLog.colAction': 'Action'", "'auditLog.colAction': 'アクション'"],
  ["'auditLog.colDetails': 'Details'", "'auditLog.colDetails': '詳細'"],
  ["'auditLog.colTime': 'Time'", "'auditLog.colTime': '時間'"],
  ["'auditLog.colUser': 'User'", "'auditLog.colUser': 'ユーザー'"],
  ["'auditLog.loading': 'Loading logs\u2026'", "'auditLog.loading': 'ログを読み込み中\u2026'"],
  ["'auditLog.logins': 'Logins (this page)'", "'auditLog.logins': 'ログイン（このページ）'"],
  ["'auditLog.noEvents': 'No events found'", "'auditLog.noEvents': 'イベントが見つかりません'"],
  ["'auditLog.page': 'Page {page} of {pages}'", "'auditLog.page': 'ページ {page} / {pages}'"],
  ["'auditLog.roleArrow': 'Role:'", "'auditLog.roleArrow': 'ロール：'"],
  ["'auditLog.roleChanges': 'Role Changes'", "'auditLog.roleChanges': 'ロール変更'"],
  ["'auditLog.searchPlaceholder': 'Search by user or action\u2026'", "'auditLog.searchPlaceholder': 'ユーザーまたはアクションで検索\u2026'"],
  ["'auditLog.subtitle': 'Track all user actions and security events across your workspace'", "'auditLog.subtitle': 'ワークスペース全体のユーザーアクションとセキュリティイベントを追跡'"],
  ["'auditLog.title': 'Audit Logs'", "'auditLog.title': '監査ログ'"],
  ["'auditLog.totalEvents': 'Total Events'", "'auditLog.totalEvents': '総イベント数'"],
  ["'auditLog.totalEventsLabel': '{total} total events'", "'auditLog.totalEventsLabel': '合計 {total} イベント'"],
  ["'auditLog.via': 'via'", "'auditLog.via': '経由'"],

  // Users
  ["'users.accessRestricted': 'Access Restricted'", "'users.accessRestricted': 'アクセス制限'"],
  ["'users.accessRestrictedDesc': 'Only Administrators can manage users and roles. Contact your admin for access.'", "'users.accessRestrictedDesc': 'ユーザー管理は管理者のみ可能です。管理者に連絡してください。'"],
  ["'users.active': 'Active'", "'users.active': 'アクティブ'"],
  ["'users.activeStatus': 'Active'", "'users.activeStatus': 'アクティブ'"],
  ["'users.admins': 'Admins'", "'users.admins': '管理者'"],
  ["'users.allRoles': 'All Roles'", "'users.allRoles': 'すべてのロール'"],
  ["'users.cancel': 'Cancel'", "'users.cancel': 'キャンセル'"],
  ["'users.colActions': 'Actions'", "'users.colActions': 'アクション'"],
  ["'users.colLastLogin': 'Last Login'", "'users.colLastLogin': '最終ログイン'"],
  ["'users.colRole': 'Role'", "'users.colRole': 'ロール'"],
  ["'users.colStatus': 'Status'", "'users.colStatus': 'ステータス'"],
  ["'users.colUser': 'User'", "'users.colUser': 'ユーザー'"],
  ["'users.creating': 'Creating\u2026'", "'users.creating': '作成中\u2026'"],
  ["'users.deactivate': 'Deactivate'", "'users.deactivate': '無効化'"],
  ["'users.emailAddress': 'Email Address'", "'users.emailAddress': 'メールアドレス'"],
  ["'users.emailRequired': 'Email is required'", "'users.emailRequired': 'メールアドレスは必須です'"],
  ["'users.failedCreate': 'Failed to create user'", "'users.failedCreate': 'ユーザーの作成に失敗しました'"],
  ["'users.failedResend': 'Failed to resend invite'", "'users.failedResend': '招待状の再送信に失敗しました'"],
  ["'users.fullName': 'Full Name'", "'users.fullName': '氏名'"],
  ["'users.inactiveStatus': 'Inactive'", "'users.inactiveStatus': '非アクティブ'"],
  ["'users.invite': 'Invite'", "'users.invite': '招待'"],
  ["'users.inviteNote': 'An invitation email with a secure setup link will be sent to this address. The user will set their own password.'", "'users.inviteNote': '招待メールがこのアドレスに送信されます。ユーザー自身がパスワードを設定します。'"],
  ["'users.inviteResent': 'Invite resent to {email}'", "'users.inviteResent': '{email} に招待状を再送信しました'"],
  ["'users.inviteTitle': 'Invite Team Member'", "'users.inviteTitle': 'チームメンバーを招待'"],
  ["'users.inviteUser': 'Invite User'", "'users.inviteUser': 'ユーザーを招待'"],
  ["'users.lastLogin': 'Last login:'", "'users.lastLogin': '最終ログイン：'"],
  ["'users.loading': 'Loading users\u2026'", "'users.loading': 'ユーザーを読み込み中\u2026'"],
  ["'users.nameRequired': 'Name is required'", "'users.nameRequired': '名前は必須です'"],
  ["'users.networkError': 'Network error, please try again'", "'users.networkError': 'ネットワークエラー。もう一度お試しください。'"],
  ["'users.never': 'Never'", "'users.never': 'なし'"],
  ["'users.noFound': 'No users found'", "'users.noFound': 'ユーザーが見つかりません'"],
  ["'users.reactivate': 'Reactivate'", "'users.reactivate': '再有効化'"],
  ["'users.resend': 'Resend'", "'users.resend': '再送信'"],
  ["'users.role': 'Role'", "'users.role': 'ロール'"],
  ["'users.searchPlaceholder': 'Search by name or email\u2026'", "'users.searchPlaceholder': '名前またはメールで検索\u2026'"],
  ["'users.showingOf': 'Showing {count} of {total} users'", "'users.showingOf': '{total} 人中 {count} 人を表示'"],
  ["'users.subtitle': 'Manage team members, roles, and access permissions'", "'users.subtitle': 'チームメンバー、ロール、アクセス権限を管理'"],
  ["'users.title': 'User Management'", "'users.title': 'ユーザー管理'"],
  ["'users.totalUsers': 'Total Users'", "'users.totalUsers': '総ユーザー数'"],
  ["'users.you': 'You'", "'users.you': 'あなた'"],

  // Dashboard
  ["'dashboard.webhooks': 'Webhooks'", "'dashboard.webhooks': 'Webhooks'"],

  // FAQ
  ["'faq.badge': 'FAQ'", "'faq.badge': 'よくある質問'"],
  ["'faq.title': 'Frequently asked questions'", "'faq.title': 'よくある質問'"],
  ["'faq.cat1': 'Getting Started'", "'faq.cat1': 'はじめに'"],
  ["'faq.cat2': 'Product & Features'", "'faq.cat2': '製品と機能'"],
  ["'faq.cat3': 'Security & Support'", "'faq.cat3': 'セキュリティとサポート'"],
  ["'faq.cat4': 'Integrations & API'", "'faq.cat4': '連携とAPI'"],
  ["'faq.stillQuestions': 'Still have questions?'", "'faq.stillQuestions': 'まだ質問がありますか？'"],
  ["'faq.stillDesc': 'Our team is here to help. Reach out any time.'", "'faq.stillDesc': 'サポートチームがお手伝いします。いつでもお問い合わせください。'"],
  ["'faq.contactSupport': 'Contact Support'", "'faq.contactSupport': 'サポートに問い合わせ'"],
  ["'faq.ctaTitle': 'Ready to get started?'", "'faq.ctaTitle': '始める準備はできましたか？'"],
  ["'faq.ctaSubtitle': 'Get the complete source code and start building today.'", "'faq.ctaSubtitle': '完全なソースコードを入手して、今日から構築を始めましょう。'"],
  ["'faq.searchPlaceholder': 'Search all articles\u2026'", "'faq.searchPlaceholder': 'すべての記事を検索\u2026'"],
  ["'faq.noResults': 'No results for'", "'faq.noResults': '検索結果はありません'"],
  ["'faq.clearSearch': 'Clear search'", "'faq.clearSearch': '検索をクリア'"],
  ["'faq.browseTopics': 'Browse by topic'", "'faq.browseTopics': 'トピック別に閲覧'"],
  ["'faq.liveChat': 'Live Chat'", "'faq.liveChat': 'ライブチャット'"],
  ["'faq.liveChatDesc': 'Chat with our team in real-time'", "'faq.liveChatDesc': 'チームとリアルタイムチャット'"],
  ["'faq.emailSupportLabel': 'Email Support'", "'faq.emailSupportLabel': 'メールサポート'"],
  ["'faq.emailSupportDesc': 'Get help within 24 hours'", "'faq.emailSupportDesc': '24時間以内にサポート'"],
  ["'faq.bookCall': 'Book a Call'", "'faq.bookCall': '通話を予約'"],
  ["'faq.bookCallDesc': 'Schedule a 30-min expert session'", "'faq.bookCallDesc': '30分のエキスパートセッションを予約'"],
  ["'faq.popularArticles': 'Popular articles'", "'faq.popularArticles': '人気記事'"],

  // Checkr
  ["'bgChecks.title': 'Background Checks'", "'bgChecks.title': 'バックグラウンドチェック'"],
  ["'bgChecks.subtitle': 'Request and manage candidate background verifications'", "'bgChecks.subtitle': '候補者のバックグラウンド確認を依頼・管理'"],
  ["'bgChecks.requestCheck': 'Request Check'", "'bgChecks.requestCheck': '確認を依頼'"],
];

let count = 0;
let notFound = [];

for (const [oldStr, newStr] of replacements) {
  if (content.includes(oldStr)) {
    content = content.replace(oldStr, newStr);
    count++;
  } else {
    notFound.push(oldStr.split("':")[0]);
  }
}

fs.writeFileSync(fp, content, 'utf-8');
console.log(`Translated ${count}/${replacements.length} Japanese keys`);
if (notFound.length > 0) {
  console.log(`Not found (${notFound.length}):`, notFound.join(', '));
}
console.log('File saved!');
