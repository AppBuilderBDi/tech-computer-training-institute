import { AlertTriangle, Database } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface SupabaseConfigBannerProps {
  compact?: boolean;
}

export function SupabaseConfigBanner({ compact = false }: SupabaseConfigBannerProps) {
  const { lang } = useLanguage();

  return (
    <div
      role="alert"
      className="border border-amber-300 bg-amber-50/90 text-amber-950 rounded-lg p-5"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-amber-950">
            {lang === 'bn'
              ? 'Supabase কনফিগারেশন প্রয়োজন'
              : 'Supabase Configuration Required'}
          </p>
          <p className="text-amber-900 leading-relaxed">
            {lang === 'bn'
              ? 'সত্যিকারের ডাটাবেস, নিবন্ধন, ডকুমেন্ট আপলোড এবং সনদ যাচাই সক্রিয় করতে VITE_SUPABASE_URL এবং VITE_SUPABASE_PUBLISHABLE_KEY এনভায়রনমেন্ট ভেরিয়েবল সেট করুন এবং supabase/migrations ফোল্ডারের SQL মাইগ্রেশন রান করুন।'
              : 'Database operations, authentication, private NID storage, and live verification require a connected Supabase project. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in your environment and run the SQL migrations in supabase/migrations/.'}
          </p>
          {!compact && (
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs font-mono text-amber-900">
              <span className="inline-flex items-center gap-1.5 bg-white/80 border border-amber-200 px-2.5 py-1 rounded">
                <Database className="w-3.5 h-3.5" />
                VITE_SUPABASE_URL
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/80 border border-amber-200 px-2.5 py-1 rounded">
                VITE_SUPABASE_PUBLISHABLE_KEY
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
