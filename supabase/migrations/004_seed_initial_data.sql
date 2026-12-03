-- 004_seed_initial_data.sql
-- Seeds official institute branding and standard computer training curriculum.
-- Contains no personal student or identity records.

INSERT INTO public.institute_settings (
  name_bn,
  name_en,
  address_en,
  address_bn,
  phone,
  email,
  website,
  authorized_signatory_name,
  authorized_signatory_title,
  certificate_title_en,
  certificate_title_bn,
  template_accent_color
)
SELECT
  'টেক কম্পিউটার ট্রেনিং ইনস্টিটিউট',
  'TECH COMPUTER TRAINING INSTITUTE',
  'Academic Bhaban, Technical Training Zone, Dhaka, Bangladesh',
  'একাডেমিক ভবন, টেকনিক্যাল ট্রেনিং জোন, ঢাকা, বাংলাদেশ',
  '+880 1700-000000',
  'info@techcomputer.edu.bd',
  'https://techcomputer.edu.bd',
  'Principal & Chief Instructor',
  'Director of Academic Certification',
  'Certificate of Completion',
  'সমাপনী প্রশিক্ষণ সনদপত্র',
  '#B8860B'
WHERE NOT EXISTS (SELECT 1 FROM public.institute_settings);

INSERT INTO public.courses (code, title_en, title_bn, duration_en, duration_bn, description_en, description_bn, is_active)
VALUES
  (
    'TT-COA-101',
    'Certificate in Office Applications & Productivity',
    'কম্পিউটার অফিস অ্যাপ্লিকেশন ও প্রোডাক্টিভিটি',
    '3 Months (120 Hours)',
    '৩ মাস (১২০ ঘণ্টা)',
    'Comprehensive training in Microsoft Word, Excel data modeling, PowerPoint presentations, Bangla & English typing, and cloud office workflows.',
    'মাইক্রোসফট ওয়ার্ড, এক্সেল ডাটা মডেলিং, পাওয়ারপয়েন্ট প্রেজেন্টেশন, বাংলা ও ইংরেজি টাইপিং এবং ক্লাউড অফিস ব্যবস্থাপনা প্রশিক্ষণ।',
    true
  ),
  (
    'TT-GD-202',
    'Professional Graphic Design & Multimedia',
    'প্রফেশনাল গ্রাফিক ডিজাইন ও মাল্টিমিডিয়া',
    '6 Months (240 Hours)',
    '৬ মাস (২৪০ ঘণ্টা)',
    'Industry-focused curriculum covering Adobe Photoshop, Illustrator, brand identity systems, print layout, and UI prototyping.',
    'অ্যাডোবি ফটোশপ, ইলাস্ট্রেটর, ব্র্যান্ড আইডেন্টিটি ডিজাইন, প্রিন্ট লেআউট এবং ইউআই প্রোটোটাইপিং বিষয়ে পূর্ণাঙ্গ প্রশিক্ষণ।',
    true
  ),
  (
    'TT-WSD-301',
    'Full-Stack Web Design & Development',
    'ফুল-স্ট্যাক ওয়েব ডিজাইন ও ডেভেলপমেন্ট',
    '6 Months (280 Hours)',
    '৬ মাস (২৮০ ঘণ্টা)',
    'Modern web engineering with HTML5, CSS3, Tailwind CSS, TypeScript, React, PostgreSQL databases, and secure deployment workflows.',
    'HTML5, CSS3, Tailwind CSS, TypeScript, React, PostgreSQL ডাটাবেস এবং নিরাপদ ডিপ্লয়মেন্ট নিয়ে আধুনিক ওয়েব ইঞ্জিনিয়ারিং।',
    true
  ),
  (
    'TT-HNE-401',
    'Computer Hardware, Networking & System Administration',
    'কম্পিউটার হার্ডওয়্যার, নেটওয়ার্কিং ও সিস্টেম অ্যাডমিনিস্ট্রেশন',
    '4 Months (160 Hours)',
    '৪ মাস (১৬০ ঘণ্টা)',
    'Hands-on hardware diagnostics, PC assembly, LAN/WAN structured cabling, router switching configuration, and Linux server fundamentals.',
    'ব্যবহারিক হার্ডওয়্যার ডায়াগনস্টিক্স, পিসি অ্যাসেম্বলি, ল্যান/ওয়্যান নেটওয়ার্কিং, রাউটার সুইচিং এবং লিনাক্স সার্ভার পরিচালনা।',
    true
  ),
  (
    'TT-DM-205',
    'Digital Marketing, Analytics & SEO',
    'ডিজিটাল মার্কেটিং, অ্যানালিটিক্স ও এসইও',
    '3 Months (120 Hours)',
    '৩ মাস (১২০ ঘণ্টা)',
    'Search engine optimization, campaign analytics, content strategy, social media management, and ethical freelancing readiness.',
    'সার্চ ইঞ্জিন অপটিমাইজেশন, ক্যাম্পেইন অ্যানালিটিক্স, কনটেন্ট স্ট্র্যাটেজি, সোশ্যাল মিডিয়া ম্যানেজমেন্ট ও ফ্রিল্যান্সিং প্রস্তুতি।',
    true
  ),
  (
    'TT-DBA-305',
    'Database Management & SQL Engineering',
    'ডাটাবেস ম্যানেজমেন্ট ও এসকিউএল ইঞ্জিনিয়ারিং',
    '4 Months (160 Hours)',
    '৪ মাস (১৬০ ঘণ্টা)',
    'Relational schema architecture, PostgreSQL query optimization, data integrity, role-based access security, and backup administration.',
    'রিলেশনাল স্কিমা ডিজাইন, PostgreSQL কুয়েরি অপটিমাইজেশন, ডাটা ইন্টিগ্রিটি, রোল-ভিত্তিক নিরাপত্তা এবং ব্যাকআপ ব্যবস্থাপনা।',
    true
  )
ON CONFLICT (code) DO NOTHING;
