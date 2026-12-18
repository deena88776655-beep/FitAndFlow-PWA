import { useEffect, useState, type FormEvent } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Language } from '../i18n/translations';

type Mode = 'signup' | 'login' | 'forgot' | 'recovery' | 'confirmation';
const RESEND_SECONDS = 45;
export const publicRegistrationEnabled = import.meta.env.VITE_PUBLIC_REGISTRATION_ENABLED === 'true';
export const passwordResetEnabled = import.meta.env.VITE_PASSWORD_RESET_ENABLED === 'true';

const words = {
  en: {
    title: { signup: 'Create your space', login: 'Welcome back', forgot: 'Reset your password', recovery: 'Choose a new password', confirmation: 'Check your email' },
    subtitle: { signup: 'Your wellness notes stay on this device.', login: 'Your local records are still right here.', forgot: 'We’ll email you a secure reset link.', recovery: 'Choose a new password for your account.', confirmation: 'We sent a verification link to the address below. Confirm it to finish setting up your account.' },
    name: 'Display name or nickname', email: 'Email', password: 'Password', newPassword: 'New password', confirmPassword: 'Confirm password',
    create: 'Create account', signIn: 'Sign in', send: 'Send reset link', save: 'Save password', guest: 'Continue as a guest',
    haveAccount: 'Already have an account? Sign in', needAccount: 'New here? Create an account', forgotLink: 'Forgot password?', back: 'Back', show: 'Show password', hide: 'Hide password',
    sentReset: 'If an account matches that email, a reset link is on its way.', resetDone: 'Password updated. You can sign in now.', resent: 'A new verification email is on its way.', resend: 'Resend email', resendWait: 'Resend available in {seconds}s',
    unavailable: 'Accounts aren’t connected yet. Please try again later.', genericError: 'We couldn’t complete that request. Check your details and try again.',
    privacy: 'Account data: your email is used for sign-in, verification and password recovery; your optional display name is stored in your profile and Auth metadata. Supabase also processes technical sign-in and session data. Health, wellness, food and workout records stay in this browser and are never sent to your account.',
    passwordRules: 'Use at least 8 characters. A longer, unique passphrase is recommended.', minPassword: 'Use at least 8 characters.', mismatch: 'Passwords do not match.',
    loading: 'Working…',
    registrationPaused: 'New registrations are paused while email delivery and account security are being tested. You can still sign in to an existing account.',
  },
  ar: {
    title: { signup: 'سوّ لك حساب', login: 'يا هلا بعودتك', forgot: 'استعادة كلمة المرور', recovery: 'اختَر كلمة مرور جديدة', confirmation: 'شيّك على إيميلك' },
    subtitle: { signup: 'سجلاتك الصحية تبقى على هالجهاز.', login: 'سجلاتك المحفوظة محليًا مثل ما هي.', forgot: 'بنرسل لك رابط آمن على بريدك.', recovery: 'اختَر كلمة مرور جديدة لحسابك.', confirmation: 'أرسلنا رابط التأكيد للإيميل هذا. أكّده عشان يكتمل حسابك.' },
    name: 'الاسم اللي تحب نستخدمه', email: 'إيميلك', password: 'كلمة المرور', newPassword: 'كلمة المرور الجديدة', confirmPassword: 'أعد كتابة كلمة المرور',
    create: 'سوّ حساب', signIn: 'دخول', send: 'أرسل رابط التغيير', save: 'احفظ كلمة المرور', guest: 'كمّل كضيف',
    haveAccount: 'عندك حساب؟ ادخل', needAccount: 'أول مرة هنا؟ سوّ حساب', forgotLink: 'نسيت كلمة المرور؟', back: 'رجوع', show: 'أظهر كلمة المرور', hide: 'أخفِ كلمة المرور',
    sentReset: 'إذا الإيميل مسجّل، بيوصلك رابط تغيير كلمة المرور.', resetDone: 'تحدّثت كلمة المرور. تقدر تدخل الحين.', resent: 'أرسلنا لك رسالة تأكيد جديدة.', resend: 'أعد إرسال الإيميل', resendWait: 'تقدر تعيد الإرسال بعد {seconds} ث',
    unavailable: 'الحسابات مو متصلة للحين. جرّب مرة ثانية بعدين.', genericError: 'ما ضبط الطلب. تأكد من البيانات وجرّب مرة ثانية.',
    privacy: 'بيانات الحساب: نستخدم إيميلك للدخول والتأكيد وتغيير كلمة المرور، واسمك الاختياري ينحفظ بملفك وبيانات الحساب. وتمرّ على Supabase بيانات تقنية عن الدخول والجلسة. سجلات الصحة والعافية والأكل والتمارين تبقى بهالمتصفح وما تنرسل لحسابك.',
    passwordRules: 'خلّ كلمة المرور ٨ أحرف على الأقل. والأفضل تكون عبارة طويلة وفريدة.', minPassword: 'خلّ كلمة المرور ٨ أحرف على الأقل.', mismatch: 'كلمتا المرور مو متطابقتين.',
    loading: 'لحظة…',
    registrationPaused: 'تسجيل الحسابات الجديدة موقف مؤقتًا لين نختبر الإيميلات وأمان الحساب. تقدر تدخل بحسابك الحالي.',
  },
} as const;

function EyeIcon({ hidden }: { hidden: boolean }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {hidden ? <><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.7 4.8 9.5 6.1a1.6 1.6 0 0 1 0 1.8 15 15 0 0 1-3.1 3.4M6.2 6.3a16.3 16.3 0 0 0-3.7 4.8 1.6 1.6 0 0 0 0 1.8C3.3 14.2 6.8 19 12 19c1 0 2-.2 2.9-.6"/></> : <><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="2.5"/></>}
  </svg>;
}

export function AuthScreen({ language, initialMode = 'signup', onClose, onSuccess }: {
  language: Language;
  initialMode?: Mode;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [mode, setMode] = useState<Mode>(
    !passwordResetEnabled && (initialMode === 'forgot' || initialMode === 'recovery') ? 'login' : initialMode,
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const copy = words[language];

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function changeMode(next: Mode) {
    setMode(next); setError(''); setMessage(''); setPassword(''); setConfirmPassword(''); setShowPassword(false); setShowConfirm(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('');
    if (mode === 'signup' && !publicRegistrationEnabled) { setError(copy.registrationPaused); return; }
    if ((mode === 'forgot' || mode === 'recovery') && !passwordResetEnabled) { setError(copy.registrationPaused); return; }
    if (!supabase || !isSupabaseConfigured) { setError(copy.unavailable); return; }
    if ((mode === 'signup' || mode === 'recovery') && password.length < 8) { setError(copy.minPassword); return; }
    if ((mode === 'signup' || mode === 'recovery') && password !== confirmPassword) { setError(copy.mismatch); return; }
    setBusy(true);
    try {
      const redirectTo = new URL(import.meta.env.BASE_URL, window.location.href).toString();
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo, data: displayName.trim() ? { display_name: displayName.trim().slice(0, 40) } : {} } });
        if (authError) throw authError;
        if (data.session) {
          if (displayName.trim()) await saveDisplayName(displayName);
          onSuccess();
        } else { setMode('confirmation'); setCooldown(RESEND_SECONDS); }
      } else if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        onSuccess();
      } else if (mode === 'forgot') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
        if (authError) throw authError;
        setMessage(copy.sentReset);
      } else if (mode === 'recovery') {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage(copy.resetDone); setPassword(''); setConfirmPassword(''); changeMode('login'); setMessage(copy.resetDone);
      }
    } catch {
      setError(copy.genericError);
    } finally { setBusy(false); }
  }

  async function resendConfirmation() {
    if (!supabase || cooldown > 0 || busy) return;
    setError(''); setMessage(''); setBusy(true);
    try {
      const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: new URL(import.meta.env.BASE_URL, window.location.href).toString() } });
      if (resendError) throw resendError;
      setMessage(copy.resent); setCooldown(RESEND_SECONDS);
    } catch { setError(copy.genericError); }
    finally { setBusy(false); }
  }

  async function saveDisplayName(value: string) {
    const clean = value.trim().slice(0, 40);
    if (!clean || !supabase) return;
    const { error: profileError } = await supabase.from('profiles').update({ display_name: clean });
    if (profileError) throw profileError;
  }

  const title = copy.title[mode];
  const hasPassword = mode === 'signup' || mode === 'login' || mode === 'recovery';
  const needsConfirm = mode === 'signup' || mode === 'recovery';
  const submitLabel = mode === 'signup' ? copy.create : mode === 'login' ? copy.signIn : mode === 'forgot' ? copy.send : copy.save;
  return <div className="account-overlay"><section className="account-card" role="dialog" aria-modal="true" aria-labelledby="account-title" aria-describedby="account-subtitle">
    <button className="account-back" type="button" onClick={onClose} aria-label={copy.back}>‹</button>
    <span className="account-mark" aria-hidden="true">✦</span>
    <p className="eyebrow">Fit &amp; Flow</p><h1 id="account-title">{title}</h1><p className="account-subtitle" id="account-subtitle">{copy.subtitle[mode]}</p>
    {mode === 'confirmation' && <div className="confirmation-email" dir="ltr">{email}</div>}
    {mode === 'signup' && !publicRegistrationEnabled && <div className="account-message" role="status">{copy.registrationPaused}<button className="registration-signin" type="button" onClick={() => changeMode('login')}>{copy.signIn}</button></div>}
    {mode !== 'confirmation' && !(mode === 'signup' && !publicRegistrationEnabled) && <form className="account-form" onSubmit={submit} aria-busy={busy}>
      {mode === 'signup' && <label>{copy.name}<input autoComplete="nickname" maxLength={40} value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>}
      {mode !== 'recovery' && <label>{copy.email}<input dir="ltr" type="email" inputMode="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>}
      {hasPassword && <>
        <label>{mode === 'recovery' ? copy.newPassword : copy.password}<span className="password-field"><input dir="ltr" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' || mode === 'recovery' ? 'new-password' : 'current-password'} required minLength={mode === 'login' ? undefined : 8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} /><button className="password-toggle" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? copy.hide : copy.show} aria-pressed={showPassword}><EyeIcon hidden={!showPassword}/></button></span>{needsConfirm && <small className="password-hint">{copy.passwordRules}</small>}</label>
        {needsConfirm && <label>{copy.confirmPassword}<span className="password-field"><input dir="ltr" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" required minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} aria-invalid={Boolean(confirmPassword && password !== confirmPassword)} /><button className="password-toggle" type="button" onClick={() => setShowConfirm((shown) => !shown)} aria-label={showConfirm ? copy.hide : copy.show} aria-pressed={showConfirm}><EyeIcon hidden={!showConfirm}/></button></span>{confirmPassword && password !== confirmPassword && <small className="password-hint mismatch-hint" role="status">{copy.mismatch}</small>}</label>}
      </>}
      {error && <p className="account-message error" role="alert">{error}</p>}{message && <p className="account-message" role="status">{message}</p>}
      <button className="primary-button account-submit" type="submit" disabled={busy}>{busy && <span className="auth-spinner" aria-hidden="true"/>}{busy ? copy.loading : submitLabel}</button>
    </form>}
    {mode === 'confirmation' && <div className="confirmation-actions">
      {error && <p className="account-message error" role="alert">{error}</p>}{message && <p className="account-message" role="status">{message}</p>}
      <button className="primary-button account-submit" type="button" disabled={busy || cooldown > 0} onClick={() => void resendConfirmation()}>{busy && <span className="auth-spinner" aria-hidden="true"/>}{cooldown > 0 ? copy.resendWait.replace('{seconds}', String(cooldown)) : copy.resend}</button>
    </div>}
    <div className="account-links">
      {mode === 'signup' && publicRegistrationEnabled && <button type="button" onClick={() => changeMode('login')}>{copy.haveAccount}</button>}
      {mode === 'login' && <>{passwordResetEnabled && <button type="button" onClick={() => changeMode('forgot')}>{copy.forgotLink}</button>}{publicRegistrationEnabled && <button type="button" onClick={() => changeMode('signup')}>{copy.needAccount}</button>}</>}
      {mode === 'forgot' && <button type="button" onClick={() => changeMode('login')}>{copy.back}</button>}
      {mode === 'recovery' && <button type="button" onClick={() => changeMode('login')}>{copy.back}</button>}
      {mode === 'confirmation' && <button type="button" onClick={() => changeMode('login')}>{copy.signIn}</button>}
    </div>
    <p className="account-privacy">{copy.privacy}</p>
    <button className="guest-link" type="button" onClick={onClose}>{copy.guest}</button>
  </section></div>;
}

export type AuthMode = Mode;
