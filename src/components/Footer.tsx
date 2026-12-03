import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import { OFFICIAL_INSTITUTE_NAME_BN, OFFICIAL_INSTITUTE_NAME_EN } from '../lib/i18n';

export function Footer() {
  const { lang, setLang, t } = useLanguage();
  const { settings } = useInstitute();
  const year = new Date().getFullYear();

  return (
    <footer className="no-print bg-[#071426] text-slate-300 border-t border-[#102A4C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-5 space-y-3">
            <p className="font-serif text-xl font-bold text-white">
              {settings.name_en || OFFICIAL_INSTITUTE_NAME_EN}
            </p>
            <p className="text-sm font-medium text-[#D4AF37]">
              {settings.name_bn || OFFICIAL_INSTITUTE_NAME_BN}
            </p>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              {lang === 'bn' ? settings.address_bn : settings.address_en}
            </p>
            <div className="text-xs text-slate-400 flex flex-wrap gap-x-3 gap-y-1 pt-1">
              <span>{settings.phone}</span>
              <span aria-hidden="true">·</span>
              <span>{settings.email}</span>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-semibold text-white">
              {lang === 'bn' ? 'পোর্টাল নেভিগেশন' : 'Portal Links'}
            </p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-white transition-colors">
                  {t.nav.verify}
                </Link>
              </li>
              <li>
                <Link to="/apply" className="hover:text-white transition-colors">
                  {t.nav.apply}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  {t.nav.register}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="font-semibold text-white">
              {lang === 'bn' ? 'সনদপত্র ও নিরাপত্তা নীতি' : 'Credential Security'}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {lang === 'bn'
                ? 'প্রতিটি সনদ কিউআর টোকেনের মাধ্যমে অনলাইনে যাচাইযোগ্য। শিক্ষার্থীর জাতীয় পরিচয়পত্রের কোনো তথ্য পাবলিক যাচাইকরণ পেজে প্রদর্শিত হয় না।'
                : 'Every credential carries a non-sequential cryptographic verification URL. Private student NID records are strictly protected and never exposed publicly.'}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors ${
                  lang === 'en'
                    ? 'bg-white text-[#0B1F3A] border-white font-semibold'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors ${
                  lang === 'bn'
                    ? 'bg-white text-[#0B1F3A] border-white font-semibold'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {year} {OFFICIAL_INSTITUTE_NAME_EN} ({OFFICIAL_INSTITUTE_NAME_BN})
          </p>
          <p>Certificate Management System</p>
        </div>
      </div>
    </footer>
  );
}
