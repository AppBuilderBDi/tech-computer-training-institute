import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  DEFAULT_INSTITUTE_CONTACT,
  OFFICIAL_INSTITUTE_NAME_BN,
  OFFICIAL_INSTITUTE_NAME_EN,
} from '../lib/i18n';
import type { Course, InstituteSettings } from '../types/database';

const FALLBACK_SETTINGS: InstituteSettings = {
  id: 'default-settings',
  name_bn: OFFICIAL_INSTITUTE_NAME_BN,
  name_en: OFFICIAL_INSTITUTE_NAME_EN,
  address_en: DEFAULT_INSTITUTE_CONTACT.address_en,
  address_bn: DEFAULT_INSTITUTE_CONTACT.address_bn,
  phone: DEFAULT_INSTITUTE_CONTACT.phone,
  email: DEFAULT_INSTITUTE_CONTACT.email,
  website: DEFAULT_INSTITUTE_CONTACT.website,
  logo_path: null,
  seal_path: null,
  signature_path: null,
  authorized_signatory_name: 'Principal & Chief Instructor',
  authorized_signatory_title: 'Director of Academic Certification',
  certificate_title_en: 'Certificate of Completion',
  certificate_title_bn: 'সমাপনী প্রশিক্ষণ সনদপত্র',
  template_accent_color: '#B8860B',
  updated_by: null,
  created_at: '',
  updated_at: '',
};

const CATALOG_REFERENCE_COURSES: Course[] = [
  {
    id: 'catalog-1',
    code: 'TT-COA-101',
    title_en: 'Certificate in Office Applications & Productivity',
    title_bn: 'কম্পিউটার অফিস অ্যাপ্লিকেশন ও প্রোডাক্টিভিটি',
    duration_en: '3 Months (120 Hours)',
    duration_bn: '৩ মাস (১২০ ঘণ্টা)',
    description_en:
      'Comprehensive training in Microsoft Word, Excel data modeling, PowerPoint presentations, Bangla & English typing, and cloud office workflows.',
    description_bn:
      'মাইক্রোসফট ওয়ার্ড, এক্সেল ডাটা মডেলিং, পাওয়ারপয়েন্ট প্রেজেন্টেশন, বাংলা ও ইংরেজি টাইপিং এবং ক্লাউড অফিস ব্যবস্থাপনা প্রশিক্ষণ।',
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'catalog-2',
    code: 'TT-GD-202',
    title_en: 'Professional Graphic Design & Multimedia',
    title_bn: 'প্রফেশনাল গ্রাফিক ডিজাইন ও মাল্টিমিডিয়া',
    duration_en: '6 Months (240 Hours)',
    duration_bn: '৬ মাস (২৪০ ঘণ্টা)',
    description_en:
      'Industry-focused curriculum covering Adobe Photoshop, Illustrator, brand identity systems, print layout, and UI prototyping.',
    description_bn:
      'অ্যাডোবি ফটোশপ, ইলাস্ট্রেটর, ব্র্যান্ড আইডেন্টিটি ডিজাইন, প্রিন্ট লেআউট এবং ইউআই প্রোটোটাইপিং বিষয়ে পূর্ণাঙ্গ প্রশিক্ষণ।',
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'catalog-3',
    code: 'TT-WSD-301',
    title_en: 'Full-Stack Web Design & Development',
    title_bn: 'ফুল-স্ট্যাক ওয়েব ডিজাইন ও ডেভেলপমেন্ট',
    duration_en: '6 Months (280 Hours)',
    duration_bn: '৬ মাস (২৮০ ঘণ্টা)',
    description_en:
      'Modern web engineering with HTML5, CSS3, Tailwind CSS, TypeScript, React, PostgreSQL databases, and secure deployment workflows.',
    description_bn:
      'HTML5, CSS3, Tailwind CSS, TypeScript, React, PostgreSQL ডাটাবেস এবং নিরাপদ ডিপ্লয়মেন্ট নিয়ে আধুনিক ওয়েব ইঞ্জিনিয়ারিং।',
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'catalog-4',
    code: 'TT-HNE-401',
    title_en: 'Computer Hardware, Networking & System Administration',
    title_bn: 'কম্পিউটার হার্ডওয়্যার, নেটওয়ার্কিং ও সিস্টেম অ্যাডমিনিস্ট্রেশন',
    duration_en: '4 Months (160 Hours)',
    duration_bn: '৪ মাস (১৬০ ঘণ্টা)',
    description_en:
      'Hands-on hardware diagnostics, PC assembly, LAN/WAN structured cabling, router switching configuration, and Linux server fundamentals.',
    description_bn:
      'ব্যবহারিক হার্ডওয়্যার ডায়াগনস্টিক্স, পিসি অ্যাসেম্বলি, ল্যান/ওয়্যান নেটওয়ার্কিং, রাউটার সুইচিং এবং লিনাক্স সার্ভার পরিচালনা।',
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'catalog-5',
    code: 'TT-DM-205',
    title_en: 'Digital Marketing, Analytics & SEO',
    title_bn: 'ডিজিটাল মার্কেটিং, অ্যানালিটিক্স ও এসইও',
    duration_en: '3 Months (120 Hours)',
    duration_bn: '৩ মাস (১২০ ঘণ্টা)',
    description_en:
      'Search engine optimization, campaign analytics, content strategy, social media management, and ethical freelancing readiness.',
    description_bn:
      'সার্চ ইঞ্জিন অপটিমাইজেশন, ক্যাম্পেইন অ্যানালিটিক্স, কনটেন্ট স্ট্র্যাটেজি, সোশ্যাল মিডিয়া ম্যানেজমেন্ট ও ফ্রিল্যান্সিং প্রস্তুতি।',
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'catalog-6',
    code: 'TT-DBA-305',
    title_en: 'Database Management & SQL Engineering',
    title_bn: 'ডাটাবেস ম্যানেজমেন্ট ও এসকিউএল ইঞ্জিনিয়ারিং',
    duration_en: '4 Months (160 Hours)',
    duration_bn: '৪ মাস (১৬০ ঘণ্টা)',
    description_en:
      'Relational schema architecture, PostgreSQL query optimization, data integrity, role-based access security, and backup administration.',
    description_bn:
      'রিলেশনাল স্কিমা ডিজাইন, PostgreSQL কুয়েরি অপটিমাইজেশন, ডাটা ইন্টিগ্রিটি, রোল-ভিত্তিক নিরাপত্তা এবং ব্যাকআপ ব্যবস্থাপনা।',
    is_active: true,
    created_at: '',
    updated_at: '',
  },
];

interface InstituteContextValue {
  settings: InstituteSettings;
  courses: Course[];
  loading: boolean;
  dbError: string | null;
  refreshInstituteData: () => Promise<void>;
}

const InstituteContext = createContext<InstituteContextValue | undefined>(undefined);

export function InstituteProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<InstituteSettings>(FALLBACK_SETTINGS);
  const [courses, setCourses] = useState<Course[]>(
    isSupabaseConfigured ? [] : CATALOG_REFERENCE_COURSES
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [dbError, setDbError] = useState<string | null>(null);

  const refreshInstituteData = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setSettings(FALLBACK_SETTINGS);
      setCourses(CATALOG_REFERENCE_COURSES);
      setLoading(false);
      return;
    }

    setLoading(true);
    setDbError(null);

    try {
      const [settingsRes, coursesRes] = await Promise.all([
        supabase
          .from('institute_settings')
          .select('*')
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('courses')
          .select('*')
          .eq('is_active', true)
          .order('code', { ascending: true }),
      ]);

      if (settingsRes.error) {
        setDbError(settingsRes.error.message);
      } else if (settingsRes.data) {
        setSettings(settingsRes.data as InstituteSettings);
      }

      if (coursesRes.error) {
        setDbError(coursesRes.error.message);
      } else if (coursesRes.data) {
        setCourses(coursesRes.data as Course[]);
      }
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Unable to reach Supabase');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshInstituteData();
  }, [refreshInstituteData]);

  return (
    <InstituteContext.Provider
      value={{
        settings,
        courses,
        loading,
        dbError,
        refreshInstituteData,
      }}
    >
      {children}
    </InstituteContext.Provider>
  );
}

export function useInstitute() {
  const ctx = useContext(InstituteContext);
  if (!ctx) {
    throw new Error('useInstitute must be used within an InstituteProvider');
  }
  return ctx;
}
