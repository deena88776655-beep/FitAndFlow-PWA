import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import type { Language } from '../i18n/translations';

type FeedbackKind = 'suggestion' | 'feature_request' | 'bug_report';
const feedbackEnabled = import.meta.env.VITE_FEEDBACK_ENABLED === 'true';

const copy = {
  en: {
    title: 'Help us improve', intro: 'Share an idea or tell us about something that needs a fix.', setup: 'Feedback is not connected yet. It will become available after the private database setup and access checks are complete.',
    ratePrivacy: 'For spam protection, the server briefly processes your connection IP to create a keyed hash. Only the hash is kept for up to 30 days; it is not attached to your feedback. Supabase may also process connection data in its service logs.',
    kind: 'What would you like to share?', suggestion: 'Suggestion', feature: 'Feature request', bug: 'Bug report', message: 'Your message', placeholder: 'Keep it general. Please don’t include email addresses, health details, or other private information.',
    noPrivate: 'Your email, steps, water, mood, sleep, workout history and other local records are never attached to this feedback.', shareName: 'Include a display name with this feedback (optional)', name: 'Display name', anonymous: 'Leave this unchecked to send anonymously.',
    send: 'Send feedback', sending: 'Sending…', success: 'Thanks for sharing. Your feedback was sent.', invalid: 'Write a message between 10 and 1,500 characters.', emailError: 'Please remove email addresses from your message.', nameError: 'A shared name must be 1 to 40 characters.', rateError: 'That’s a lot for now. Please wait a while before sending more feedback.', genericError: 'We couldn’t send that just now. Please try again later.',
  },
  ar: {
    title: 'ساعدنا نطوّر التطبيق', intro: 'شاركنا فكرة أو علّمنا عن شي يحتاج تعديل.', setup: 'استقبال الملاحظات بيتفعّل بعد ما يكتمل إعداد قاعدة البيانات واختبارات الصلاحيات.',
    ratePrivacy: 'عشان نخفف الرسائل المزعجة، يعالج السيرفر عنوان اتصالك مؤقتًا ويسوي له بصمة مشفّرة بمفتاح خاص. نحفظ البصمة بس لمدة أقصاها ٣٠ يوم، وما نرفقها بملاحظتك. وقد تحتفظ خدمات Supabase ببيانات الاتصال ضمن سجلاتها التقنية.',
    kind: 'وش ودك تشاركنا؟', suggestion: 'اقتراح', feature: 'ميزة جديدة', bug: 'بلاغ عن مشكلة', message: 'ملاحظتك', placeholder: 'خلّها عامة، ولا تكتب إيميلك أو تفاصيل صحية أو أي معلومات خاصة.',
    noPrivate: 'إيميلك وخطواتك وموياك ومزاجك ونومك وسجل تمارينك وأي بيانات محفوظة على جهازك ما تنرفق مع الملاحظة.', shareName: 'أضيف اسمي المختار مع الملاحظة (اختياري)', name: 'الاسم', anonymous: 'خلّ الخيار بدون تحديد عشان ترسل ملاحظتك بدون اسم.',
    send: 'أرسل الملاحظة', sending: 'جاري الإرسال…', success: 'يعطيك العافية، وصلتنا ملاحظتك.', invalid: 'اكتب ملاحظة من ١٠ إلى ١٥٠٠ حرف.', emailError: 'احذف عناوين الإيميل من الملاحظة.', nameError: 'الاسم لازم يكون من حرف إلى ٤٠ حرف.', rateError: 'أرسلنا كثير خلال وقت قصير. انتظر شوي وجرّب مرة ثانية.', genericError: 'ما قدرنا نرسلها الحين. جرّب بعدين.',
  },
} as const;

function looksLikeEmail(value: string) {
  return /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i.test(value);
}

export function HelpImprove({ language, initialName = '' }: { language: Language; initialName?: string }) {
  const t = copy[language];
  const [kind, setKind] = useState<FeedbackKind>('suggestion');
  const [message, setMessage] = useState('');
  const [shareName, setShareName] = useState(false);
  const [displayName, setDisplayName] = useState(initialName.slice(0, 40));
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNotice(null);
    const cleanMessage = message.trim();
    const cleanName = displayName.trim();
    if (cleanMessage.length < 10 || cleanMessage.length > 1500) { setNotice({ type: 'error', text: t.invalid }); return; }
    if (looksLikeEmail(cleanMessage)) { setNotice({ type: 'error', text: t.emailError }); return; }
    if (shareName && (!cleanName || cleanName.length > 40 || looksLikeEmail(cleanName))) { setNotice({ type: 'error', text: t.nameError }); return; }
    if (!supabase) { setNotice({ type: 'error', text: t.genericError }); return; }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke('submit-feedback', {
      body: {
        kind,
        message: cleanMessage,
        shareDisplayName: shareName,
        displayName: shareName ? cleanName : null,
        website,
      },
    });
    setBusy(false);
    if (error || !data?.ok) {
      const code = data?.code;
      const errorText = code === 'rate_limited' ? t.rateError : code === 'email_not_allowed' ? t.emailError : code === 'invalid_display_name' ? t.nameError : code === 'invalid_message' ? t.invalid : t.genericError;
      setNotice({ type: 'error', text: errorText });
      return;
    }
    setMessage(''); setWebsite('');
    setNotice({ type: 'success', text: t.success });
  }

  return <section className="profile-section help-improve-section" dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <div className="help-improve-heading"><span className="help-improve-sparkle" aria-hidden="true">✦</span><div><h2>{t.title}</h2><p>{t.intro}</p></div></div>
    <p className="help-improve-privacy">{t.ratePrivacy}</p>
    {!feedbackEnabled ? <p className="help-improve-setup">{t.setup}</p> : <>
      <p className="help-improve-privacy">{t.noPrivate}</p>
      <form className="feedback-form" onSubmit={submit} aria-busy={busy}>
        <label>{t.kind}<select value={kind} onChange={(event) => setKind(event.target.value as FeedbackKind)}><option value="suggestion">{t.suggestion}</option><option value="feature_request">{t.feature}</option><option value="bug_report">{t.bug}</option></select></label>
        <label>{t.message}<textarea required minLength={10} maxLength={1500} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t.placeholder}/><small className="feedback-counter" aria-live="polite">{message.length}/1500</small></label>
        <label className="feedback-consent"><input type="checkbox" checked={shareName} onChange={(event) => setShareName(event.target.checked)}/><span>{t.shareName}</span></label>
        {shareName && <label>{t.name}<input type="text" autoComplete="nickname" maxLength={40} value={displayName} onChange={(event) => setDisplayName(event.target.value)}/></label>}
        <div className="feedback-honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)}/></label></div>
        {notice && <p className={`feedback-notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
        <button className="primary-button feedback-submit" type="submit" disabled={busy}>{busy && <span className="auth-spinner" aria-hidden="true"/>}{busy ? t.sending : t.send}</button>
      </form>
    </>}
  </section>;
}
