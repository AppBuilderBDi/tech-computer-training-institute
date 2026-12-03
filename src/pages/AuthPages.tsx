import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { SupabaseConfigBanner } from '../components/SupabaseConfigBanner';

interface LoginLocationState {
  registered?: boolean;
  requiresEmailConfirmation?: boolean;
  email?: string;
}

export function LoginPage() {
  const { lang, t } = useLanguage();
  const { settings } = useInstitute();
  const { signIn, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LoginLocationState | null) || null;

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState(locationState?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(() => {
    if (!locationState?.registered) return null;
    if (locationState.requiresEmailConfirmation) {
      return t.auth.registrationSuccess;
    }
    return lang === 'bn'
      ? 'নিবন্ধন সফল হয়েছে! এখন আপনার ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।'
      : 'Registration successful! Please sign in with your email and password.';
  });

  useEffect(() => {
    if (locationState?.email) {
      setEmail(locationState.email);
    }
  }, [locationState?.email]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    const { error: signInError } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (signInError) {
      setError(signInError);
      return;
    }
    navigate('/dashboard');
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    const { error: resetError } = await resetPassword(email.trim());
    setSubmitting(false);
    if (resetError) {
      setError(resetError);
      return;
    }
    setMessage(t.auth.passwordResetSent);
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        {!isSupabaseConfigured && <SupabaseConfigBanner compact />}

        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-6">
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold text-[#9A6F09]">
              {lang === 'bn' ? settings.name_bn : settings.name_en}
            </p>
            <h1 className="font-serif text-3xl font-bold text-[#0B1F3A]">
              {mode === 'login' ? t.auth.loginTitle : t.auth.forgotTitle}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {mode === 'login' ? t.auth.loginSubtitle : t.auth.forgotSubtitle}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md p-3"
            >
              {error}
            </div>
          )}
          {message && (
            <div
              role="status"
              className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md p-3"
            >
              {message}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.auth.email}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={!isSupabaseConfigured || submitting}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.auth.password}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setMessage(null);
                    }}
                    className="text-xs font-medium text-[#9A6F09] hover:underline cursor-pointer"
                  >
                    {t.auth.forgotLink}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!isSupabaseConfigured || submitting}
                    className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!isSupabaseConfigured || submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                {submitting ? t.common.loading : t.auth.submitLogin}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.auth.email}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={!isSupabaseConfigured || submitting}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!isSupabaseConfigured || submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                {submitting ? t.common.loading : t.auth.submitReset}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setMessage(null);
                }}
                className="w-full text-center text-xs font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
              >
                {t.auth.backToLogin}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            {t.auth.noAccount}{' '}
            <Link to="/register" className="font-semibold text-[#0B1F3A] hover:underline">
              {t.auth.registerLink}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { lang, t } = useLanguage();
  const { settings } = useInstitute();
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার সঠিক পূর্ণ নাম লিখুন।'
          : 'Please enter your valid full name.'
      );
      return;
    }

    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 16) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে একটি সঠিক মোবাইল নম্বর লিখুন।'
          : 'Please enter a valid phone number.'
      );
      return;
    }

    if (password.length < 8) {
      setError(
        lang === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
          : 'Password must be at least 8 characters long.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        lang === 'bn'
          ? 'পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।'
          : 'Passwords do not match.'
      );
      return;
    }

    setSubmitting(true);
    const { error: signUpError, requiresEmailConfirmation } = await signUp({
      fullName: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      password,
    });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError);
      return;
    }

    navigate('/login', {
      replace: true,
      state: {
        registered: true,
        requiresEmailConfirmation,
        email: trimmedEmail,
      } satisfies LoginLocationState,
    });
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-lg space-y-6">
        {!isSupabaseConfigured && <SupabaseConfigBanner compact />}

        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold text-[#9A6F09]">
              {lang === 'bn' ? settings.name_bn : settings.name_en}
            </p>
            <h1 className="font-serif text-3xl font-bold text-[#0B1F3A]">
              {t.auth.registerTitle}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.auth.registerSubtitle}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md p-3"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reg-fullname"
                className="block text-xs font-semibold text-slate-700"
              >
                {t.auth.fullName} *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder={lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Enter your full name'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={!isSupabaseConfigured || submitting}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {t.auth.email} *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="student@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={!isSupabaseConfigured || submitting}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {t.auth.phone} *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="+880 1XXX-XXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={!isSupabaseConfigured || submitting}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-slate-700"
              >
                {t.auth.password} *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder={
                    lang === 'bn' ? 'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড' : 'Minimum 8 characters'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={!isSupabaseConfigured || submitting}
                  className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs font-semibold text-slate-700"
              >
                {t.auth.confirmPassword} *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder={
                    lang === 'bn' ? 'পাসওয়ার্ড পুনরায় লিখুন' : 'Re-enter your password'
                  }
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={!isSupabaseConfigured || submitting}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3">
              <ShieldCheck className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'নিবন্ধন সম্পন্ন হলে স্বয়ংক্রিয়ভাবে আপনার শিক্ষার্থী প্রোফাইল তৈরি হবে এবং আপনাকে লগইন পেজে নিয়ে যাওয়া হবে।'
                  : 'Your student portal account is provisioned securely via Supabase Auth, and you will be redirected to the sign-in page upon completion.'}
              </span>
            </div>

            <button
              type="submit"
              disabled={!isSupabaseConfigured || submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {submitting ? t.common.loading : t.auth.submitRegister}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            {t.auth.haveAccount}{' '}
            <Link to="/login" className="font-semibold text-[#0B1F3A] hover:underline">
              {t.auth.loginLink}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
