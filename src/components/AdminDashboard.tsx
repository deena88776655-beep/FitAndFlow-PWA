import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Language } from '../i18n/translations';

type FeedbackKind = 'suggestion' | 'feature_request' | 'bug_report';
type FeedbackStatus = 'new' | 'reviewing' | 'planned' | 'completed' | 'declined';
type FeedbackRow = { id: string; kind: FeedbackKind; message: string; author_display_name: string | null; status: FeedbackStatus; created_at: string; updated_at: string };
type MemberRow = { display_name: string; joined_at: string };
type AnnouncementRow = { id: string; title_en: string; title_ar: string; body_en: string; body_ar: string; published_at: string | null; expires_at: string | null; created_at: string; updated_at: string };
type AdminClient = SupabaseClient;
type Panel = 'overview' | 'feedback' | 'announcements' | 'roadmap';
type Notice = { kind: 'ok' | 'error'; text: string } | null;

const copy = {
  en: {
    eyebrow: 'PRIVATE ADMIN AREA', title: 'Admin dashboard', subtitle: 'Signed-in access is checked by Supabase on every protected request.', back: 'Back to Fit & Flow', loading: 'Checking administrator access…', deniedTitle: 'Admin access required', denied: 'This account is signed in, but the server did not authorize administrator access. Ask the project owner to verify the admin allowlist.', retry: 'Try again', error: 'The admin data could not be loaded. Check the backend connection and permissions.',
    overview: 'Overview', feedback: 'Feedback', announcements: 'Announcements', roadmap: 'Roadmap', registered: 'Registered accounts', registeredNote: 'Includes accounts that may still be waiting for email confirmation.', names: 'Chosen display names', noNames: 'No display names have been shared yet.', joined: 'Joined',
    feedbackTitle: 'Community feedback', feedbackNote: 'Only the message, type, optional consented display name, status and date appear here. Email, account IDs and health records are not read.', emptyFeedback: 'No feedback has been submitted yet.', anonymous: 'Anonymous', kind: { suggestion: 'Suggestion', feature_request: 'Feature request', bug_report: 'Bug report' }, status: { new: 'New', reviewing: 'Reviewing', planned: 'Planned', completed: 'Completed', declined: 'Declined' }, saveStatus: 'Saving…', statusSaved: 'Status updated.', statusError: 'Could not update this status.',
    announcementTitle: 'App announcements', announcementNote: 'Drafts stay unpublished. Publishing makes the content eligible for the app’s public announcement feed; no account identifiers are stored here.', addAnnouncement: 'New announcement', edit: 'Edit', remove: 'Delete', draft: 'Draft', published: 'Published', expired: 'Expired', titleEn: 'English title', titleAr: 'Arabic title', bodyEn: 'English message', bodyAr: 'Arabic message', publishAt: 'Publish time', expiresAt: 'Optional expiry', saveDraft: 'Save draft', publish: 'Publish', update: 'Save changes', cancel: 'Cancel', emptyAnnouncements: 'No announcements yet.', saved: 'Announcement saved.', deleted: 'Announcement deleted.', saveError: 'Could not save the announcement.', deleteError: 'Could not delete the announcement.', deleteConfirm: 'Delete this announcement? This cannot be undone.', publishConfirm: 'Publish this announcement so it can appear to app users?',
    version: 'Current app version', current: 'Current', plannedLabel: 'Planned', roadmapNote: 'These are roadmap items, not implemented features.', roadmapItems: ['Finish authentication, account deletion and access-control testing', 'Test and activate the private feedback system', 'Add user-facing announcements after admin permissions are verified', 'Review free web-push options and privacy requirements'], roadmapSafe: 'The dashboard does not read email addresses, account IDs, wellness data or workout histories.', retryLoad: 'Refresh data', refreshed: 'Data refreshed.', noTimestamp: 'Date unavailable',
  },
  ar: {
    eyebrow: 'مساحة الإدارة الخاصة', title: 'لوحة الإدارة', subtitle: 'الخادم يتحقق من صلاحية الحساب مع كل طلب محمي.', back: 'العودة إلى Fit & Flow', loading: 'نتأكد من صلاحية الإدارة…', deniedTitle: 'تحتاج صلاحية إدارة', denied: 'الحساب مسجّل دخول، لكن الخادم ما أعطاه صلاحية الإدارة. راجع مالك المشروع عشان يتأكد من قائمة المدراء.', retry: 'جرّب مرة ثانية', error: 'ما قدرنا نحمّل بيانات الإدارة. تأكد من اتصال وإعدادات قاعدة البيانات.',
    overview: 'نظرة عامة', feedback: 'آراء المستخدمين', announcements: 'إعلانات التطبيق', roadmap: 'خطة التطوير', registered: 'الحسابات المسجّلة', registeredNote: 'يشمل الحسابات اللي يمكن تنتظر تأكيد الإيميل.', names: 'الأسماء المختارة', noNames: 'ما فيه أسماء مختارة للحين.', joined: 'تاريخ التسجيل',
    feedbackTitle: 'آراء المستخدمين', feedbackNote: 'تطلع هنا الملاحظة ونوعها والاسم المختار بموافقة صاحبه وحالتها وتاريخها فقط. ما نقرأ الإيميل أو رقم الحساب أو بيانات الصحة.', emptyFeedback: 'ما وصلتنا ملاحظات للحين.', anonymous: 'بدون اسم', kind: { suggestion: 'اقتراح', feature_request: 'ميزة جديدة', bug_report: 'بلاغ عن مشكلة' }, status: { new: 'جديد', reviewing: 'نراجعه', planned: 'مخطط له', completed: 'مكتمل', declined: 'ما راح نضيفه' }, saveStatus: 'جاري الحفظ…', statusSaved: 'تحدّثت الحالة.', statusError: 'ما قدرنا نحدّث الحالة.',
    announcementTitle: 'إعلانات التطبيق', announcementNote: 'المسودات ما تظهر للمستخدمين. نشر الإعلان يجهزه للظهور بخلاصة الإعلانات العامة، وما نحفظ معه أي معرّف لحساب.', addAnnouncement: 'إعلان جديد', edit: 'تعديل', remove: 'حذف', draft: 'مسودة', published: 'منشور', expired: 'منتهي', titleEn: 'العنوان بالإنجليزي', titleAr: 'العنوان بالعربي', bodyEn: 'الرسالة بالإنجليزي', bodyAr: 'الرسالة بالعربي', publishAt: 'وقت النشر', expiresAt: 'انتهاء اختياري', saveDraft: 'احفظ كمسودة', publish: 'انشر', update: 'حفظ التعديل', cancel: 'إلغاء', emptyAnnouncements: 'ما فيه إعلانات للحين.', saved: 'انحفظ الإعلان.', deleted: 'انحذف الإعلان.', saveError: 'ما قدرنا نحفظ الإعلان.', deleteError: 'ما قدرنا نحذف الإعلان.', deleteConfirm: 'تحذف الإعلان؟ ما نقدر نرجّعه بعد الحذف.', publishConfirm: 'تنشر الإعلان عشان يصير متاح يظهر لمستخدمي التطبيق؟',
    version: 'إصدار التطبيق الحالي', current: 'الحالي', plannedLabel: 'مخطط له', roadmapNote: 'هذي أفكار قادمة، ولسه ما تنفذت.', roadmapItems: ['إكمال اختبار الدخول وحذف الحساب والصلاحيات', 'اختبار استقبال الملاحظات الخاصة وتفعيله', 'إظهار الإعلانات للمستخدمين بعد التحقق من صلاحيات الإدارة', 'مراجعة خيارات الإشعارات المجانية وخصوصيتها'], roadmapSafe: 'لوحة الإدارة ما تقرأ الإيميلات أو معرّفات الحسابات أو بيانات العافية والتمارين.', retryLoad: 'حدّث البيانات', refreshed: 'تحدّثت البيانات.', noTimestamp: 'التاريخ غير متوفر',
  },
} as const;

function formatDate(value: string | null, language: Language, noTimestamp: string) {
  if (!value) return noTimestamp;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return noTimestamp;
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function toLocalInput(value: string | null) {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function AdminDashboard({ db, language, version, onBack }: { db: AdminClient | null; language: Language; version: string; onBack: () => void }) {
  const t = copy[language];
  const [panel, setPanel] = useState<Panel>('overview');
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied' | 'error'>('checking');
  const [count, setCount] = useState<number | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [feedbackRows, setFeedbackRows] = useState<FeedbackRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const [editing, setEditing] = useState<AnnouncementRow | 'new' | null>(null);
  const [publishOnSave, setPublishOnSave] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [publishAt, setPublishAt] = useState(() => toLocalInput(null));
  const [expiresAt, setExpiresAt] = useState('');

  const loadData = useCallback(async () => {
    if (!db) { setAccess('error'); return; }
    setAccess('checking'); setNotice(null);
    const { data: total, error: accessError } = await db.rpc('admin_registered_user_count');
    if (accessError) {
      setAccess(accessError.code === '42501' || /admin access|required|permission denied/i.test(accessError.message) ? 'denied' : 'error');
      setCount(null); setMembers([]); setFeedbackRows([]); setAnnouncements([]);
      return;
    }
    const [namesResult, feedbackWithNameResult, announcementsResult] = await Promise.all([
      db.rpc('admin_user_display_names'),
      db.from('feedback').select('id,kind,message,author_display_name,status,created_at,updated_at').order('created_at', { ascending: false }),
      db.from('announcements').select('id,title_en,title_ar,body_en,body_ar,published_at,expires_at,created_at,updated_at').order('created_at', { ascending: false }),
    ]);
    let feedbackError = feedbackWithNameResult.error;
    let safeFeedbackRows = (feedbackWithNameResult.data ?? []) as FeedbackRow[];
    if (feedbackError && /author_display_name|column/i.test(feedbackError.message)) {
      const legacyFeedback = await db.from('feedback').select('id,kind,message,status,created_at,updated_at').order('created_at', { ascending: false });
      feedbackError = legacyFeedback.error;
      safeFeedbackRows = (legacyFeedback.data ?? []).map((row) => ({ ...(row as Omit<FeedbackRow, 'author_display_name'>), author_display_name: null }));
    }
    if (namesResult.error || feedbackError || announcementsResult.error) {
      setAccess('error'); setCount(null); setMembers([]); setFeedbackRows([]); setAnnouncements([]); return;
    }
    const verifiedCount = Number(total);
    if (!Number.isSafeInteger(verifiedCount) || verifiedCount < 0) {
      setAccess('error'); setCount(null); setMembers([]); setFeedbackRows([]); setAnnouncements([]); return;
    }
    setCount(verifiedCount);
    setMembers((namesResult.data ?? []) as MemberRow[]);
    setFeedbackRows(safeFeedbackRows);
    setAnnouncements((announcementsResult.data ?? []) as AnnouncementRow[]);
    setAccess('allowed');
  }, [db]);

  useEffect(() => { void loadData(); }, [loadData]);

  function startCreate() {
    setEditing('new'); setTitleEn(''); setTitleAr(''); setBodyEn(''); setBodyAr(''); setPublishAt(toLocalInput(null)); setExpiresAt(''); setPublishOnSave(false); setNotice(null);
  }
  function startEdit(item: AnnouncementRow) {
    setEditing(item); setTitleEn(item.title_en); setTitleAr(item.title_ar); setBodyEn(item.body_en); setBodyAr(item.body_ar); setPublishAt(toLocalInput(item.published_at)); setExpiresAt(item.expires_at ? toLocalInput(item.expires_at) : ''); setPublishOnSave(Boolean(item.published_at)); setNotice(null);
  }

  async function changeFeedbackStatus(item: FeedbackRow, status: FeedbackStatus) {
    if (!db) return;
    setBusyId(item.id); setNotice(null);
    const { error } = await db.from('feedback').update({ status }).eq('id', item.id);
    setBusyId('');
    if (error) { setNotice({ kind: 'error', text: t.statusError }); return; }
    setFeedbackRows((current) => current.map((row) => row.id === item.id ? { ...row, status } : row));
    setNotice({ kind: 'ok', text: t.statusSaved });
  }

  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!db || !editing) return;
    if (publishOnSave && !window.confirm(t.publishConfirm)) return;
    setBusyId('announcement'); setNotice(null);
    const payload = {
      title_en: titleEn.trim(), title_ar: titleAr.trim(), body_en: bodyEn.trim(), body_ar: bodyAr.trim(),
      published_at: publishOnSave ? (publishAt ? new Date(publishAt).toISOString() : new Date().toISOString()) : null,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
    };
    const result = editing === 'new'
      ? await db.from('announcements').insert(payload)
      : await db.from('announcements').update(payload).eq('id', editing.id);
    setBusyId('');
    if (result.error) { setNotice({ kind: 'error', text: t.saveError }); return; }
    setEditing(null); setNotice({ kind: 'ok', text: t.saved }); await loadData();
  }

  async function deleteAnnouncement(item: AnnouncementRow) {
    if (!db || !window.confirm(t.deleteConfirm)) return;
    setBusyId(item.id); setNotice(null);
    const { error } = await db.from('announcements').delete().eq('id', item.id);
    setBusyId('');
    if (error) { setNotice({ kind: 'error', text: t.deleteError }); return; }
    setAnnouncements((current) => current.filter((row) => row.id !== item.id)); setNotice({ kind: 'ok', text: t.deleted });
  }

  const nav: { id: Panel; label: string }[] = [{ id: 'overview', label: t.overview }, { id: 'feedback', label: t.feedback }, { id: 'announcements', label: t.announcements }, { id: 'roadmap', label: t.roadmap }];
  return <div className="admin-page" dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <header className="admin-topbar"><button className="secondary-button admin-back" type="button" onClick={onBack}>{t.back}</button><span className="admin-version">Fit &amp; Flow · v{version}</span></header>
    <div className="admin-inner">
      <section className="admin-heading"><p className="eyebrow">{t.eyebrow}</p><h1>{t.title}</h1><p>{t.subtitle}</p></section>
      {access === 'checking' && <div className="admin-state" role="status"><span className="admin-spinner" aria-hidden="true"/>{t.loading}</div>}
      {access === 'denied' && <div className="admin-state admin-denied" role="alert"><h2>{t.deniedTitle}</h2><p>{t.denied}</p><button className="secondary-button" type="button" onClick={() => void loadData()}>{t.retry}</button></div>}
      {access === 'error' && <div className="admin-state admin-denied" role="alert"><p>{t.error}</p><button className="secondary-button" type="button" onClick={() => void loadData()}>{t.retry}</button></div>}
      {access === 'allowed' && <>
        <nav className="admin-tabs" aria-label={t.title}>{nav.map((item) => <button key={item.id} type="button" aria-current={panel === item.id ? 'page' : undefined} className={panel === item.id ? 'active' : ''} onClick={() => { setPanel(item.id); setEditing(null); setNotice(null); }}>{item.label}</button>)}</nav>
        <div className="admin-toolbar"><span className="admin-access-chip">● {language === 'ar' ? 'تم التحقق من صلاحية الإدارة' : 'Server verified admin access'}</span><button type="button" className="admin-refresh" onClick={() => void loadData()}>{t.retryLoad}</button></div>
        {notice && <p className={`admin-notice ${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
        {panel === 'overview' && <>
          <section className="admin-metric-card"><span>{t.registered}</span><strong>{count === null ? '—' : new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US').format(count)}</strong><small>{t.registeredNote}</small></section>
          <section className="admin-panel"><div className="admin-section-heading"><h2>{t.names}</h2><span>{members.length}</span></div>
            {members.length ? <div className="admin-member-list">{members.map((member, index) => <div className="admin-member" key={`${member.joined_at}-${index}`}><span className="admin-avatar" aria-hidden="true">{member.display_name.trim().slice(0, 1).toLocaleUpperCase()}</span><strong>{member.display_name}</strong><small>{t.joined}: {formatDate(member.joined_at, language, t.noTimestamp)}</small></div>)}</div> : <p className="admin-empty">{t.noNames}</p>}
          </section>
          <p className="admin-privacy-note">{t.roadmapSafe}</p>
        </>}
        {panel === 'feedback' && <section className="admin-panel"><div className="admin-section-heading"><div><h2>{t.feedbackTitle}</h2><p>{t.feedbackNote}</p></div><span>{feedbackRows.length}</span></div>
          {feedbackRows.length ? <div className="admin-feedback-list">{feedbackRows.map((item) => <article className="admin-feedback" key={item.id}><div className="admin-feedback-meta"><span className="admin-kind">{t.kind[item.kind]}</span><time dateTime={item.created_at}>{formatDate(item.created_at, language, t.noTimestamp)}</time></div><small className="admin-feedback-author">{item.author_display_name ?? t.anonymous}</small><p>{item.message}</p><label className="admin-status-field"><span>{language === 'ar' ? 'الحالة' : 'Status'}</span><select disabled={busyId === item.id} value={item.status} onChange={(event) => void changeFeedbackStatus(item, event.target.value as FeedbackStatus)}>{(Object.keys(t.status) as FeedbackStatus[]).map((status) => <option key={status} value={status}>{t.status[status]}</option>)}</select>{busyId === item.id && <small>{t.saveStatus}</small>}</label></article>)}</div> : <p className="admin-empty">{t.emptyFeedback}</p>}
        </section>}
        {panel === 'announcements' && <section className="admin-panel"><div className="admin-section-heading"><div><h2>{t.announcementTitle}</h2><p>{t.announcementNote}</p></div>{!editing && <button className="primary-button admin-add" type="button" onClick={startCreate}>{t.addAnnouncement}</button>}</div>
          {editing && <form className="admin-announcement-form" onSubmit={saveAnnouncement}>
            <label>{t.titleEn}<input required maxLength={120} value={titleEn} onChange={(event) => setTitleEn(event.target.value)}/></label>
            <label dir="rtl">{t.titleAr}<input required maxLength={120} value={titleAr} onChange={(event) => setTitleAr(event.target.value)}/></label>
            <label>{t.bodyEn}<textarea required maxLength={2000} rows={4} value={bodyEn} onChange={(event) => setBodyEn(event.target.value)}/></label>
            <label dir="rtl">{t.bodyAr}<textarea required maxLength={2000} rows={4} value={bodyAr} onChange={(event) => setBodyAr(event.target.value)}/></label>
            <label className="admin-check"><input type="checkbox" checked={publishOnSave} onChange={(event) => setPublishOnSave(event.target.checked)}/>{t.published}</label>
            {publishOnSave && <label>{t.publishAt}<input type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)}/></label>}
            <label>{t.expiresAt}<input type="datetime-local" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)}/></label>
            <div className="admin-form-actions"><button className="secondary-button" type="button" onClick={() => setEditing(null)}>{t.cancel}</button><button className="secondary-button" type="submit" disabled={busyId === 'announcement' || publishOnSave}>{busyId === 'announcement' ? '…' : t.saveDraft}</button>{publishOnSave && <button className="primary-button admin-add" type="submit" disabled={busyId === 'announcement'}>{busyId === 'announcement' ? '…' : editing === 'new' ? t.publish : t.update}</button>}</div>
          </form>}
          {announcements.length ? <div className="admin-announcement-list">{announcements.map((item) => <article className="admin-announcement" key={item.id}><div className="admin-feedback-meta"><span className={`admin-kind ${item.published_at ? 'published' : ''}`}>{item.published_at ? t.published : t.draft}</span><time dateTime={item.created_at}>{formatDate(item.created_at, language, t.noTimestamp)}</time></div><h3>{language === 'ar' ? item.title_ar : item.title_en}</h3><p>{language === 'ar' ? item.body_ar : item.body_en}</p>{item.published_at && <small>{t.publishAt}: {formatDate(item.published_at, language, t.noTimestamp)}</small>}<div className="admin-form-actions"><button className="secondary-button" type="button" onClick={() => startEdit(item)}>{t.edit}</button><button className="secondary-button admin-delete" type="button" disabled={busyId === item.id} onClick={() => void deleteAnnouncement(item)}>{t.remove}</button></div></article>)}</div> : !editing && <p className="admin-empty">{t.emptyAnnouncements}</p>}
        </section>}
        {panel === 'roadmap' && <section className="admin-panel"><div className="admin-section-heading"><div><h2>{t.roadmap}</h2><p>{t.roadmapNote}</p></div></div><div className="admin-version-card"><span>{t.current}</span><strong>Fit &amp; Flow v{version}</strong><small>{t.version}</small></div><ol className="admin-roadmap">{t.roadmapItems.map((item, index) => <li key={item}><span>{index + 1}</span><p>{item}</p><small>{t.plannedLabel}</small></li>)}</ol></section>}
      </>}
    </div>
  </div>;
}
