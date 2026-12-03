import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck,
  Mail,
  MapPin,
  Phone,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { SupabaseConfigBanner } from '../components/SupabaseConfigBanner';

const COURSE_IMAGES = [
  '/src/assets/images/course_software_dev_1796302522193.jpg',
  '/src/assets/images/course_graphic_design_1796302522896.jpg',
  '/src/assets/images/course_networking_lab_1796302523435.jpg',
];

export function HomePage() {
  const { lang, t } = useLanguage();
  const { settings, courses, dbError } = useInstitute();
  const navigate = useNavigate();
  const [verifyQuery, setVerifyQuery] = useState('');

  const handleVerifySubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = verifyQuery.trim();
    if (!cleaned) {
      navigate('/verify');
      return;
    }
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="bg-slate-50 text-slate-900">
      {!isSupabaseConfigured && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <SupabaseConfigBanner compact />
        </div>
      )}
      {isSupabaseConfigured && dbError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div
            role="alert"
            className="border border-rose-300 bg-rose-50 text-rose-950 rounded-lg p-4 text-sm"
          >
            <p className="font-semibold">
              {lang === 'bn'
                ? 'Supabase সংযোগ বা মাইগ্রেশন ত্রুটি'
                : 'Supabase Connection / Schema Error'}
            </p>
            <p className="text-xs text-rose-900 mt-1 font-mono">{dbError}</p>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Content */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#9A6F09]">
                  {t.hero.eyebrow}
                </p>

                <div className="space-y-2">
                  <p className="text-base sm:text-lg font-semibold text-[#0B1F3A]">
                    {settings.name_bn}
                  </p>
                  <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    {settings.name_en}
                  </p>
                </div>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#0B1F3A] leading-[1.08] [text-wrap:balance]">
                  {t.hero.title}
                </h1>

                <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    to="/apply"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.hero.ctaApply}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/verify"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:border-[#0B1F3A] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <QrCode className="w-4 h-4 text-[#9A6F09]" />
                    {t.hero.ctaVerify}
                  </Link>
                </div>
              </div>

              {/* Quick Certificate Verification Search */}
              <form
                onSubmit={handleVerifySubmit}
                className="bg-slate-50 border border-slate-200 rounded-lg p-4 sm:p-5 space-y-2.5"
              >
                <label
                  htmlFor="hero-verify-input"
                  className="block text-xs font-semibold text-[#0B1F3A]"
                >
                  {t.verify.title}
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="hero-verify-input"
                      type="text"
                      value={verifyQuery}
                      onChange={(e) => setVerifyQuery(e.target.value)}
                      placeholder={t.hero.searchPlaceholder}
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#B8860B] hover:bg-[#9A6F09] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.hero.searchButton}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Architectural Visual */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="relative flex-1 rounded-lg overflow-hidden border border-slate-200 bg-[#0B1F3A] min-h-[320px]">
                <img
                  src="/src/assets/images/hero_computer_lab_1796302521312.jpg"
                  alt="TECH COMPUTER TRAINING INSTITUTE Laboratory"
                  referrerPolicy="no-referrer"
                  className="w-full h-full lg:h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071426]/90 via-[#071426]/55 to-transparent p-6 text-white">
                  <p className="text-xs font-medium text-[#D4AF37]">
                    {lang === 'bn' ? settings.name_bn : settings.name_en}
                  </p>
                  <p className="text-sm font-medium mt-1">
                    {lang === 'bn'
                      ? 'প্রাতিষ্ঠানিক কম্পিউটার ল্যাব ও ডিজিটাল সনদ রেজিস্ট্রি'
                      : 'Supervised Computing Laboratories & Digital Credential Registry'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Institutional Operational Strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                {String(courses.length).padStart(2, '0')}
              </p>
              <p className="text-xs font-medium text-slate-600">{t.hero.statCourses}</p>
            </div>
            <div className="space-y-1">
              <p className="font-serif text-2xl font-bold text-[#0B1F3A]">
                100%
              </p>
              <p className="text-xs font-medium text-slate-600">{t.hero.statVerification}</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-[#0B1F3A]">
                SHA-256
              </p>
              <p className="text-xs font-medium text-slate-600">{t.hero.statQr}</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-[#0B1F3A]">
                297×210
              </p>
              <p className="text-xs font-medium text-slate-600">{t.hero.statStandard}</p>
            </div>
          </div>
        </div>
      </section>

      {/* About Institute Section */}
      <section className="py-16 lg:py-24 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#9A6F09]">
                {t.about.kicker}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1F3A] leading-tight [text-wrap:balance]">
                {t.about.title}
              </h2>
              <p className="text-sm font-semibold text-[#0B1F3A]">
                {settings.name_bn} · {settings.name_en}
              </p>
            </div>
            <div className="lg:col-span-7 space-y-4 text-slate-600 leading-relaxed max-w-prose">
              <p>{t.about.p1}</p>
              <p>{t.about.p2}</p>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.about.pillars.map((pillar, idx) => {
              const Icon = idx === 0 ? ShieldCheck : idx === 1 ? QrCode : CheckCircle2;
              return (
                <div
                  key={pillar.title}
                  className="bg-white border border-slate-200 rounded-lg p-6 space-y-3"
                >
                  <Icon className="w-6 h-6 text-[#B8860B]" />
                  <h3 className="text-base font-semibold text-[#0B1F3A]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Available Courses Section */}
      <section id="courses" className="py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-slate-200">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#9A6F09]">
                {t.courses.kicker}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
                {t.courses.title}
              </h2>
              <p className="text-sm text-slate-600">{t.courses.subtitle}</p>
            </div>
            <Link
              to="/apply"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] hover:text-[#9A6F09] transition-colors whitespace-nowrap shrink-0"
            >
              {t.hero.ctaApply}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, idx) => {
              const photo = idx < COURSE_IMAGES.length ? COURSE_IMAGES[idx] : null;
              return (
                <article
                  key={course.id}
                  className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {photo ? (
                      <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                        <img
                          src={photo}
                          alt={lang === 'bn' ? course.title_bn : course.title_en}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-24 bg-[#0B1F3A] px-6 flex items-center justify-between text-white">
                        <span className="font-mono text-xs tracking-wider text-[#D4AF37]">
                          {course.code}
                        </span>
                        <BookOpen className="w-5 h-5 text-slate-300" />
                      </div>
                    )}

                    <div className="p-6 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                        <span>{course.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lang === 'bn' ? course.duration_bn : course.duration_en}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#0B1F3A] leading-snug">
                        {lang === 'bn' ? course.title_bn : course.title_en}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {lang === 'bn' ? course.description_bn : course.description_en}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    <Link
                      to={`/apply?course=${encodeURIComponent(course.id)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-[#9A6F09] transition-colors"
                    >
                      {t.courses.applyCourse}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Certificate Verification Works */}
      <section className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2 mb-12">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#9A6F09]">
              {t.howItWorks.kicker}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
              {t.howItWorks.title}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.howItWorks.steps.map((step, idx) => {
              const StepIcon =
                idx === 0
                  ? FileCheck
                  : idx === 1
                  ? ShieldCheck
                  : idx === 2
                  ? Award
                  : QrCode;
              return (
                <div
                  key={step.num}
                  className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#9A6F09]">
                      {step.num}
                    </span>
                    <StepIcon className="w-5 h-5 text-[#0B1F3A]" />
                  </div>
                  <h3 className="text-base font-semibold text-[#0B1F3A] leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0B1F3A] text-white rounded-lg p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-3">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#D4AF37]">
                {t.contact.kicker}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold">
                {t.contact.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {settings.name_bn} — {settings.name_en}
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="space-y-1">
                <p className="text-xs text-[#D4AF37] flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5" />
                  {t.contact.addressLabel}
                </p>
                <p className="text-slate-200">
                  {lang === 'bn' ? settings.address_bn : settings.address_en}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[#D4AF37] flex items-center gap-1.5 font-medium">
                  <Phone className="w-3.5 h-3.5" />
                  {t.contact.phoneLabel}
                </p>
                <p className="text-slate-200 font-mono">{settings.phone}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[#D4AF37] flex items-center gap-1.5 font-medium">
                  <Mail className="w-3.5 h-3.5" />
                  {t.contact.emailLabel}
                </p>
                <p className="text-slate-200">{settings.email}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[#D4AF37] flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  {t.contact.hoursLabel}
                </p>
                <p className="text-slate-200">{t.contact.hoursValue}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
