import { useEffect, useState } from 'react';
import { Database, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  adminSetHostVerification,
  adminToggleUserSuspension,
  adminUpdateReportStatus,
  deleteExperienceListing,
  fetchAdminDashboardData,
  seedDemoCatalogToFirestore,
  updateExperienceStatus,
} from '@/src/services/travelService';
import type { Booking, Experience, HostProfile, Report, UserAccount } from '@/src/types/travel';

export function AdminDashboard({ onRefreshCatalog }: { onRefreshCatalog: () => Promise<void> }) {
  const { firebaseUser, userAccount, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'hosts' | 'users' | 'experiences' | 'reports'>('overview');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [hosts, setHosts] = useState<HostProfile[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [seeding, setSeeding] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminDashboardData();
      setUsers(data.users);
      setHosts(data.hosts);
      setExperiences(data.experiences);
      setReports(data.reports);
      setBookings(data.bookings);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAll();
    }
  }, [isAdmin]);

  if (!isAdmin || !firebaseUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Shield className="w-8 h-8 text-[#B42318] mx-auto mb-3" />
        <h1 className="font-display text-2xl font-semibold text-[#132A1E]">Admin Access Restricted</h1>
        <p className="text-sm text-[#4A5D52] mt-2">
          This area is protected by Firestore security rules and requires a verified administrator account.
        </p>
      </div>
    );
  }

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const count = await seedDemoCatalogToFirestore();
      await loadAll();
      await onRefreshCatalog();
      showToast({
        type: 'success',
        title: 'Demo catalog seeded',
        message: `Synced ${count} sample demo host and experience documents to Firestore.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Seed failed',
        message: err instanceof Error ? err.message : 'Unable to seed demo data.',
      });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#C86D2D]">Platform Governance</p>
          <h1 className="font-display text-3xl font-semibold text-[#132A1E] mt-1">Admin Console</h1>
        </div>
        <button
          type="button"
          onClick={handleSeedDemo}
          disabled={seeding}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#132A1E] disabled:opacity-60"
        >
          <Database className="w-4 h-4" />
          {seeding ? 'Seeding Firestore...' : 'Seed Demo Catalog to Firestore'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#E2E6DE] pb-3 mb-6">
        {[
          { id: 'overview', label: 'Platform Activity' },
          { id: 'hosts', label: `Local Hosts (${hosts.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'experiences', label: `Experiences (${experiences.length})` },
          { id: 'reports', label: `Reports (${reports.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === item.id ? 'bg-[#1B4332] text-white' : 'bg-[#F1F3EF] text-[#4A5D52] hover:text-[#132A1E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl border border-[#E2E6DE] bg-white animate-pulse" />
      ) : (
        <>
          {tab === 'overview' && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Registered Users', val: users.length },
                { label: 'Host Profiles', val: hosts.length },
                { label: 'Experiences', val: experiences.length },
                { label: 'Total Bookings', val: bookings.length },
                { label: 'Open Reports', val: reports.filter((r) => r.status === 'open').length },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-[#E2E6DE] bg-white p-5">
                  <p className="text-xs text-[#4A5D52]">{stat.label}</p>
                  <p className="font-mono text-2xl font-semibold text-[#132A1E] mt-1 tabular-nums">{stat.val}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'hosts' && (
            <div className="space-y-3">
              {hosts.map((h) => (
                <div
                  key={h.id}
                  className="rounded-2xl border border-[#E2E6DE] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#132A1E]">
                      {h.fullName} {h.isDemo ? '· Demo' : ''}
                    </p>
                    <p className="text-xs text-[#4A5D52]">
                      {h.location}, {h.state} · Verification: <strong className="capitalize">{h.verificationStatus}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={h.isDemo}
                      onClick={async () => {
                        await adminSetHostVerification(
                          h.id,
                          h.uid,
                          'verified',
                          firebaseUser.uid,
                          userAccount?.fullName || 'Admin'
                        );
                        await loadAll();
                        await onRefreshCatalog();
                        showToast({ type: 'success', title: 'Host verified' });
                      }}
                      className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminSetHostVerification(
                          h.id,
                          h.uid,
                          'unverified',
                          firebaseUser.uid,
                          userAccount?.fullName || 'Admin'
                        );
                        await loadAll();
                        await onRefreshCatalog();
                        showToast({ type: 'info', title: 'Verification set to unverified' });
                      }}
                      className="rounded-lg border border-[#E2E6DE] px-3 py-1.5 text-xs font-medium text-[#132A1E]"
                    >
                      Revoke
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-3">
              {users.map((u) => (
                <div
                  key={u.uid}
                  className="rounded-2xl border border-[#E2E6DE] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#132A1E]">{u.fullName}</p>
                    <p className="text-xs text-[#4A5D52]">
                      {u.email} · Role: {u.accountType} · {u.suspended ? 'Suspended' : 'Active'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminToggleUserSuspension(u.uid, !u.suspended);
                      await loadAll();
                      showToast({ type: 'info', title: u.suspended ? 'User unsuspended' : 'User suspended' });
                    }}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      u.suspended
                        ? 'bg-[#1B4332] text-white'
                        : 'border border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]'
                    }`}
                  >
                    {u.suspended ? 'Reinstate Account' : 'Suspend Account'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'experiences' && (
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-2xl border border-[#E2E6DE] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#132A1E]">{exp.title}</p>
                    <p className="text-xs text-[#4A5D52]">
                      Host: {exp.hostName} · {exp.destination} · Status: {exp.status}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateExperienceStatus(
                          exp.id,
                          exp.status === 'published' ? 'unpublished' : 'published'
                        );
                        await loadAll();
                        await onRefreshCatalog();
                      }}
                      className="rounded-lg border border-[#E2E6DE] px-3 py-1.5 text-xs font-medium text-[#132A1E]"
                    >
                      {exp.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteExperienceListing(exp.id, exp.hostUid);
                        await loadAll();
                        await onRefreshCatalog();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#FECDCA] px-3 py-1.5 text-xs font-medium text-[#B42318]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-[#E2E6DE] bg-white p-8 text-center text-sm text-[#4A5D52]">
                  No reports submitted.
                </div>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="rounded-2xl border border-[#E2E6DE] bg-white p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#132A1E]">
                        {rep.targetType}: {rep.targetTitle}
                      </p>
                      <span className="text-xs font-semibold capitalize text-[#C86D2D]">{rep.status}</span>
                    </div>
                    <p className="text-xs text-[#4A5D52]">
                      Reported by {rep.reporterName} · Reason: {rep.reason}
                    </p>
                    <p className="text-sm text-[#132A1E]">{rep.details}</p>
                    <div className="flex gap-2 pt-2">
                      {(['reviewed', 'resolved', 'dismissed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await adminUpdateReportStatus(rep.id, st, `Marked ${st} by admin`);
                            await loadAll();
                          }}
                          className="rounded-lg border border-[#E2E6DE] px-3 py-1.5 text-xs font-medium capitalize text-[#132A1E] hover:bg-[#F9FAF8]"
                        >
                          Mark {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
