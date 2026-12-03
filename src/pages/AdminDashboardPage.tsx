import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Application,
  AuditLog,
  Certificate,
  Course,
  Student,
  StudentDocument,
} from '../types/database';
import { SupabaseConfigBanner } from '../components/SupabaseConfigBanner';
import { AdminApplicationsTab } from '../components/admin/AdminApplicationsTab';
import { AdminCertificatesTab } from '../components/admin/AdminCertificatesTab';
import {
  AdminAuditLogsTab,
  AdminCoursesTab,
  AdminSettingsTab,
  AdminStudentsTab,
} from '../components/admin/AdminStudentsCoursesSettings';

type AdminTab =
  | 'overview'
  | 'applications'
  | 'students'
  | 'certificates'
  | 'courses'
  | 'settings'
  | 'audit';

export function AdminDashboardPage() {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const { lang, t } = useLanguage();
  const { settings, refreshInstituteData } = useInstitute();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [applications, setApplications] = useState<Application[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [docsByApp, setDocsByApp] = useState<Record<string, StudentDocument[]>>({});
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const loadAllAdminData = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured || !user || !isAdmin) return;
    setLoadingData(true);
    try {
      const [appsRes, studRes, certRes, courseRes, docsRes, logsRes] =
        await Promise.all([
          supabase
            .from('applications')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('students')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('certificates')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('courses').select('*').order('code', { ascending: true }),
          supabase.from('documents').select('*'),
          supabase
            .from('audit_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),
        ]);

      if (appsRes.data) setApplications(appsRes.data as Application[]);
      if (studRes.data) setStudents(studRes.data as Student[]);
      if (certRes.data) setCertificates(certRes.data as Certificate[]);
      if (courseRes.data) setCourses(courseRes.data as Course[]);
      if (logsRes.data) setAuditLogs(logsRes.data as AuditLog[]);
      if (docsRes.data) {
        const map: Record<string, StudentDocument[]> = {};
        for (const d of docsRes.data as StudentDocument[]) {
          if (!map[d.application_id]) map[d.application_id] = [];
          map[d.application_id].push(d);
        }
        setDocsByApp(map);
      }
      await refreshInstituteData();
    } finally {
      setLoadingData(false);
    }
  }, [user, isAdmin, refreshInstituteData]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const logAudit = async (
    action: string,
    entityType: string,
    entityId: string | null,
    details: Record<string, unknown>
  ) => {
    if (!supabase || !user) return;
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      actor_email: user.email,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        {t.common.loading}
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-4xl mx-auto py-14 px-4">
        <SupabaseConfigBanner />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-16 px-4 flex items-center justify-center">
        <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-700 mx-auto" />
          <h1 className="font-serif text-2xl font-bold text-[#0B1F3A]">
            Restricted Registrar Access
          </h1>
          <p className="text-sm text-slate-600">
            Admin privileges are verified strictly through server-side Supabase{' '}
            <code className="font-mono text-xs">user_roles</code>. Public admin
            registration is disabled.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
            >
              {t.nav.login}
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-md"
            >
              {t.common.backHome}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = applications.filter(
    (a) => a.status === 'pending' || a.status === 'under_review'
  ).length;
  const approvedCount = applications.filter(
    (a) => a.status === 'approved' || a.status === 'certificate_issued'
  ).length;
  const rejectedCount = applications.filter((a) => a.status === 'rejected').length;

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: t.admin.overview, icon: LayoutDashboard },
    { id: 'applications', label: t.admin.applications, icon: ClipboardList },
    { id: 'students', label: t.admin.students, icon: Users },
    { id: 'certificates', label: t.admin.certificates, icon: Award },
    { id: 'courses', label: t.admin.courses, icon: BookOpen },
    { id: 'settings', label: t.admin.settings, icon: Settings },
    { id: 'audit', label: t.admin.auditLogs, icon: History },
  ];

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <aside className="no-print lg:w-64 bg-[#0B1F3A] text-slate-200 shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-slate-800 space-y-1">
            <p className="text-[11px] font-semibold text-[#D4AF37]">
              {lang === 'bn' ? settings.name_bn : settings.name_en}
            </p>
            <p className="font-serif text-xl font-bold text-white">{t.admin.title}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B1F3A] font-semibold'
                      : 'text-slate-300 hover:bg-[#102A4C] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 border border-slate-700 hover:bg-[#102A4C] rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.nav.logout}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden">
        {loadingData && (
          <div className="text-xs text-slate-500">{t.common.loading}</div>
        )}

        {tab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h1 className="font-serif text-3xl font-bold text-[#0B1F3A]">
                {t.admin.overview}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {settings.name_bn} · {settings.name_en}
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              {[
                { label: t.admin.metrics.totalStudents, value: students.length },
                { label: t.admin.metrics.totalApplications, value: applications.length },
                { label: t.admin.metrics.pendingApplications, value: pendingCount },
                { label: t.admin.metrics.approvedApplications, value: approvedCount },
                { label: t.admin.metrics.rejectedApplications, value: rejectedCount },
                { label: t.admin.metrics.issuedCertificates, value: certificates.length },
              ].map((m) => (
                <div
                  key={m.label}
                  className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5"
                >
                  <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                    {m.value}
                  </p>
                  <p className="text-xs font-medium text-slate-600">{m.label}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-[#0B1F3A]">
                  Recent Pending Applications
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('applications')}
                  className="text-xs font-semibold text-[#9A6F09] hover:underline cursor-pointer"
                >
                  Manage All
                </button>
              </div>
              {applications.filter((a) => a.status === 'pending').length === 0 ? (
                <p className="text-xs text-slate-500">No pending applications.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {applications
                    .filter((a) => a.status === 'pending')
                    .slice(0, 5)
                    .map((app) => (
                      <div
                        key={app.id}
                        className="py-3 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-[#0B1F3A]">
                            {app.application_number}
                          </span>{' '}
                          · <span className="font-semibold">{app.full_name}</span>
                          <p className="text-slate-500 mt-0.5">
                            {app.course_name_snapshot}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('applications')}
                          className="px-3 py-1.5 font-semibold border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'applications' && (
          <AdminApplicationsTab
            applications={applications}
            docsByApp={docsByApp}
            adminUserId={user.id}
            adminEmail={user.email || ''}
            onRefresh={loadAllAdminData}
            onLogAudit={logAudit}
          />
        )}

        {tab === 'students' && (
          <AdminStudentsTab
            students={students}
            onRefresh={loadAllAdminData}
            onLogAudit={logAudit}
          />
        )}

        {tab === 'certificates' && (
          <AdminCertificatesTab
            certificates={certificates}
            settings={settings}
            adminUserId={user.id}
            onRefresh={loadAllAdminData}
            onLogAudit={logAudit}
          />
        )}

        {tab === 'courses' && (
          <AdminCoursesTab
            courses={courses}
            onRefresh={loadAllAdminData}
            onLogAudit={logAudit}
          />
        )}

        {tab === 'settings' && (
          <AdminSettingsTab
            settings={settings}
            adminUserId={user.id}
            onRefresh={loadAllAdminData}
            onLogAudit={logAudit}
          />
        )}

        {tab === 'audit' && <AdminAuditLogsTab logs={auditLogs} />}
      </main>
    </div>
  );
}
