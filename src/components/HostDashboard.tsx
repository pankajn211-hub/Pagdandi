import React, { useEffect, useState } from 'react';
import { Calendar, Check, Edit3, Eye, EyeOff, MessageSquare, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  deleteExperienceListing,
  fetchHostById,
  fetchHostExperiences,
  saveExperienceListing,
  saveHostProfile,
  updateBookingStatus,
  updateExperienceStatus,
  uploadImageFile,
} from '@/src/services/travelService';
import {
  EXPERIENCE_CATEGORIES,
  type Booking,
  type DifficultyLevel,
  type Experience,
  type ExperienceCategory,
  type ExperienceStatus,
  type HostProfile,
  type PageView,
  type Review,
} from '@/src/types/travel';

interface HostDashboardProps {
  hostBookings: Booking[];
  reviews: Review[];
  onRefreshData: () => Promise<void>;
  onNavigate: (page: PageView) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function HostDashboard({
  hostBookings,
  reviews,
  onRefreshData,
  onNavigate,
}: HostDashboardProps) {
  const { firebaseUser, userAccount } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'experiences' | 'create' | 'bookings' | 'profile'>('overview');
  const [hostProfile, setHostProfile] = useState<HostProfile | null>(null);
  const [myExperiences, setMyExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);

  // Host Profile Form State
  const [hName, setHName] = useState(userAccount?.fullName || '');
  const [hPhoto, setHPhoto] = useState(userAccount?.photoURL || '');
  const [hLocation, setHLocation] = useState('');
  const [hState, setHState] = useState('Uttarakhand');
  const [hHometown, setHHometown] = useState('');
  const [hShortIntro, setHShortIntro] = useState('');
  const [hAbout, setHAbout] = useState('');
  const [hLanguages, setHLanguages] = useState('Hindi, English');
  const [hYears, setHYears] = useState(3);
  const [hExpertise, setHExpertise] = useState('Trekking and Hiking, Village Exploration');
  const [hInterests, setHInterests] = useState('Local Cuisine, Mountain Ecology');
  const [hPrice, setHPrice] = useState(1500);
  const [hAvailability, setHAvailability] = useState('Available Thu–Sun · By request');
  const [hDays, setHDays] = useState<string[]>(['Thu', 'Fri', 'Sat', 'Sun']);
  const [requestVerify, setRequestVerify] = useState(false);
  const [savingHost, setSavingHost] = useState(false);

  // Experience Editor Form State
  const [editingExpId, setEditingExpId] = useState<string | undefined>(undefined);
  const [eTitle, setETitle] = useState('');
  const [eDesc, setEDesc] = useState('');
  const [eDest, setEDest] = useState('');
  const [eState, setEState] = useState('Uttarakhand');
  const [eMeeting, setEMeeting] = useState('');
  const [eCategory, setECategory] = useState<ExperienceCategory>('Hidden Places');
  const [ePhotoUrl, setEPhotoUrl] = useState('/src/assets/images/dest_uttarakhand_chopta_1796924372824.jpg');
  const [eDuration, setEDuration] = useState('4 hours');
  const [ePrice, setEPrice] = useState(1600);
  const [eGroupSize, setEGroupSize] = useState(6);
  const [eDates, setEDates] = useState('2026-12-20, 2026-12-24, 2026-12-28');
  const [eDifficulty, setEDifficulty] = useState<DifficultyLevel>('Moderate');
  const [eIncluded, setEIncluded] = useState('Local host guidance, Traditional tea & snacks');
  const [eNotIncluded, setENotIncluded] = useState('Personal transport, Trekking boots');
  const [eSafety, setESafety] = useState('Carry sturdy walking shoes and 1L water.');
  const [eStatus, setEStatus] = useState<ExperienceStatus>('published');
  const [savingExp, setSavingExp] = useState(false);

  // Booking response drafts
  const [suggestDates, setSuggestDates] = useState<Record<string, string>>({});
  const [hostNotes, setHostNotes] = useState<Record<string, string>>({});

  const loadHostData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [hp, exps] = await Promise.all([
        fetchHostById(firebaseUser.uid),
        fetchHostExperiences(firebaseUser.uid),
      ]);
      if (hp) {
        setHostProfile(hp);
        setHName(hp.fullName);
        setHPhoto(hp.photoURL || '');
        setHLocation(hp.location);
        setHState(hp.state);
        setHHometown(hp.hometown || '');
        setHShortIntro(hp.shortIntro);
        setHAbout(hp.about);
        setHLanguages(hp.languages.join(', '));
        setHYears(hp.yearsExperience);
        setHExpertise(hp.expertise.join(', '));
        setHInterests((hp.interests || []).join(', '));
        setHPrice(hp.startingPrice);
        setHAvailability(hp.availability);
        setHDays(hp.availableDays || ['Sat', 'Sun']);
      }
      setMyExperiences(exps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHostData();
  }, [firebaseUser?.uid]);

  if (!firebaseUser || !userAccount) return null;

  const myReviews = reviews.filter((r) => r.hostUid === firebaseUser.uid);
  const pendingCount = hostBookings.filter((b) => b.status === 'pending').length;
  const acceptedCount = hostBookings.filter((b) => b.status === 'accepted').length;
  const completedCount = hostBookings.filter((b) => b.status === 'completed').length;
  const avgRating =
    myReviews.length > 0
      ? (myReviews.reduce((sum, r) => sum + r.overallRating, 0) / myReviews.length).toFixed(1)
      : '—';

  const handleSaveHostProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hShortIntro.trim().length < 10 || hAbout.trim().length < 20) {
      showToast({
        type: 'error',
        title: 'More detail needed',
        message: 'Short intro needs 10+ chars and About needs 20+ chars.',
      });
      return;
    }
    setSavingHost(true);
    try {
      const saved = await saveHostProfile(firebaseUser.uid, {
        fullName: hName,
        photoURL: hPhoto || undefined,
        location: hLocation,
        state: hState,
        hometown: hHometown,
        shortIntro: hShortIntro,
        about: hAbout,
        languages: hLanguages.split(',').map((s) => s.trim()).filter(Boolean),
        yearsExperience: hYears,
        expertise: hExpertise.split(',').map((s) => s.trim()).filter(Boolean),
        interests: hInterests.split(',').map((s) => s.trim()).filter(Boolean),
        startingPrice: hPrice,
        availability: hAvailability,
        availableDays: hDays,
        requestVerification: requestVerify,
      });
      setHostProfile(saved);
      await onRefreshData();
      showToast({ type: 'success', title: 'Host profile saved' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: err instanceof Error ? err.message : 'Unable to save host profile.',
      });
    } finally {
      setSavingHost(false);
    }
  };

  const resetExpForm = () => {
    setEditingExpId(undefined);
    setETitle('');
    setEDesc('');
    setEDest('');
    setEState(hState || 'Uttarakhand');
    setEMeeting('');
    setECategory('Hidden Places');
    setEPhotoUrl('/src/assets/images/dest_uttarakhand_chopta_1796924372824.jpg');
    setEDuration('4 hours');
    setEPrice(1600);
    setEGroupSize(6);
    setEDates('2026-12-20, 2026-12-24');
    setEDifficulty('Moderate');
    setEIncluded('Local host guidance, Traditional tea & snacks');
    setENotIncluded('Personal transport');
    setESafety('Carry sturdy footwear and water.');
    setEStatus('published');
  };

  const startEditExperience = (exp: Experience) => {
    setEditingExpId(exp.id);
    setETitle(exp.title);
    setEDesc(exp.description);
    setEDest(exp.destination);
    setEState(exp.state);
    setEMeeting(exp.meetingLocation);
    setECategory(exp.category);
    setEPhotoUrl(exp.photos[0] || '');
    setEDuration(exp.duration);
    setEPrice(exp.pricePerPerson);
    setEGroupSize(exp.groupSize);
    setEDates((exp.availableDates || []).join(', '));
    setEDifficulty(exp.difficultyLevel);
    setEIncluded((exp.included || []).join(', '));
    setENotIncluded((exp.notIncluded || []).join(', '));
    setESafety(exp.safetyInfo || '');
    setEStatus(exp.status);
    setTab('create');
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (eTitle.trim().length < 4 || eDesc.trim().length < 20) {
      showToast({
        type: 'error',
        title: 'Incomplete listing',
        message: 'Title needs 4+ characters and description needs 20+ characters.',
      });
      return;
    }
    setSavingExp(true);
    try {
      await saveExperienceListing(
        {
          uid: firebaseUser.uid,
          fullName: hostProfile?.fullName || userAccount.fullName,
          photoURL: hostProfile?.photoURL || userAccount.photoURL,
        },
        {
          id: editingExpId,
          title: eTitle,
          description: eDesc,
          destination: eDest,
          state: eState,
          meetingLocation: eMeeting,
          category: eCategory,
          photos: [ePhotoUrl],
          duration: eDuration,
          pricePerPerson: ePrice,
          groupSize: eGroupSize,
          availableDates: eDates.split(',').map((s) => s.trim()).filter(Boolean),
          difficultyLevel: eDifficulty,
          included: eIncluded.split(',').map((s) => s.trim()).filter(Boolean),
          notIncluded: eNotIncluded.split(',').map((s) => s.trim()).filter(Boolean),
          safetyInfo: eSafety,
          status: eStatus,
        }
      );
      await loadHostData();
      await onRefreshData();
      resetExpForm();
      setTab('experiences');
      showToast({ type: 'success', title: editingExpId ? 'Experience updated' : 'Experience created' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not save experience',
        message: err instanceof Error ? err.message : 'Check fields and try again.',
      });
    } finally {
      setSavingExp(false);
    }
  };

  const handleBookingAction = async (
    bk: Booking,
    nextStatus: Booking['status'],
    useSuggestedDate = false
  ) => {
    try {
      await updateBookingStatus({
        booking: bk,
        nextStatus,
        suggestedDate: useSuggestedDate ? suggestDates[bk.id] : undefined,
        hostNote: hostNotes[bk.id],
        actorUid: firebaseUser.uid,
        actorName: hostProfile?.fullName || userAccount.fullName,
      });
      await onRefreshData();
      showToast({ type: 'success', title: useSuggestedDate ? 'Alternate date suggested' : `Booking ${nextStatus}` });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Unable to update booking.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#2D6A4F]">Local Host Workspace</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#132A1E]">
            {hostProfile?.fullName || userAccount.fullName}
          </h1>
          <p className="text-xs text-[#4A5D52] mt-1 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F]" />
            Verification: {hostProfile?.verificationStatus || 'Profile not created yet'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6DE] bg-white px-3.5 py-2 text-xs font-semibold text-[#132A1E]"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#2D6A4F]" />
            Messages
          </button>
          <button
            type="button"
            onClick={() => {
              resetExpForm();
              setTab('create');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132A1E]"
          >
            <Plus className="w-4 h-4" />
            Create Experience
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E2E6DE] pb-3 mb-6">
        {[
          { id: 'overview', label: 'Analytics & Overview' },
          { id: 'bookings', label: `Booking Requests (${hostBookings.length})` },
          { id: 'experiences', label: `My Experiences (${myExperiences.length})` },
          { id: 'create', label: editingExpId ? 'Edit Experience' : 'New Experience' },
          { id: 'profile', label: 'Host Profile & Availability' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id ? 'bg-[#1B4332] text-white' : 'bg-[#F1F3EF] text-[#4A5D52] hover:text-[#132A1E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl border border-[#E2E6DE] bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Overview */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Pending Requests', value: pendingCount },
                  { label: 'Accepted Bookings', value: acceptedCount },
                  { label: 'Completed Experiences', value: completedCount },
                  { label: 'Average Rating', value: avgRating },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-[#E2E6DE] bg-white p-5">
                    <p className="text-xs text-[#4A5D52]">{stat.label}</p>
                    <p className="font-mono text-2xl font-semibold text-[#132A1E] mt-1 tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {!hostProfile && (
                <div className="rounded-2xl border border-[#C86D2D]/40 bg-[#FFF8F3] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#132A1E]">
                      Complete your public Host Profile
                    </h2>
                    <p className="text-xs text-[#4A5D52] mt-1">
                      Create your host bio, languages, hometown, and availability so travellers can discover and connect with you.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('profile')}
                    className="rounded-lg bg-[#C86D2D] px-4 py-2 text-xs font-semibold text-white shrink-0"
                  >
                    Set Up Host Profile
                  </button>
                </div>
              )}

              <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6">
                <h2 className="font-display text-xl font-semibold text-[#132A1E] mb-3">
                  Recent Reviews ({myReviews.length})
                </h2>
                {myReviews.length === 0 ? (
                  <p className="text-sm text-[#4A5D52]">No verified reviews received yet.</p>
                ) : (
                  <div className="space-y-3">
                    {myReviews.map((r) => (
                      <div key={r.id} className="border-t border-[#E2E6DE] pt-3 first:border-t-0 first:pt-0">
                        <p className="text-xs font-semibold text-[#132A1E]">
                          {r.travellerName} · {r.overallRating.toFixed(1)}/5 · {r.experienceTitle}
                        </p>
                        <p className="text-sm text-[#4A5D52] mt-1">{r.feedback}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bookings Management */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              {hostBookings.length === 0 ? (
                <div className="rounded-2xl border border-[#E2E6DE] bg-white p-10 text-center text-sm text-[#4A5D52]">
                  <Calendar className="w-7 h-7 text-[#2D6A4F] mx-auto mb-2" />
                  No booking requests received yet.
                </div>
              ) : (
                hostBookings.map((bk) => (
                  <div key={bk.id} className="rounded-2xl border border-[#E2E6DE] bg-white p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold capitalize text-[#2D6A4F]">
                          {bk.status} · Preferred date: <span className="font-mono">{bk.preferredDate}</span>
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#132A1E] mt-1">
                          {bk.experienceTitle}
                        </h3>
                        <p className="text-xs text-[#4A5D52] mt-1">
                          Traveller: <strong className="text-[#132A1E]">{bk.travellerName}</strong> ·{' '}
                          {bk.travellersCount} travellers · Est. ₹{bk.totalEstimate.toLocaleString('en-IN')}
                        </p>
                        <p className="text-sm text-[#132A1E] mt-2 bg-[#F9FAF8] border border-[#E2E6DE] rounded-lg p-3">
                          “{bk.message}”
                        </p>
                      </div>
                    </div>

                    {(bk.status === 'pending' || bk.status === 'accepted') && (
                      <div className="border-t border-[#E2E6DE] pt-4 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={hostNotes[bk.id] || ''}
                            onChange={(e) => setHostNotes({ ...hostNotes, [bk.id]: e.target.value })}
                            placeholder="Optional note to traveller..."
                            className="rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs text-[#132A1E]"
                          />
                          {bk.status === 'pending' && (
                            <div className="flex gap-2">
                              <input
                                type="date"
                                value={suggestDates[bk.id] || ''}
                                onChange={(e) => setSuggestDates({ ...suggestDates, [bk.id]: e.target.value })}
                                className="flex-1 rounded-lg border border-[#E2E6DE] px-2.5 py-2 text-xs"
                              />
                              <button
                                type="button"
                                disabled={!suggestDates[bk.id]}
                                onClick={() => handleBookingAction(bk, 'pending', true)}
                                className="rounded-lg border border-[#CBD2C4] px-3 py-2 text-xs font-semibold text-[#132A1E] disabled:opacity-50"
                              >
                                Suggest Date
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {bk.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleBookingAction(bk, 'accepted')}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Accept Request
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBookingAction(bk, 'rejected')}
                                className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2 text-xs font-semibold text-[#B42318]"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {bk.status === 'accepted' && (
                            <button
                              type="button"
                              onClick={() => handleBookingAction(bk, 'completed')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#2D6A4F] px-3.5 py-2 text-xs font-semibold text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Mark Completed
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* My Experiences */}
          {tab === 'experiences' && (
            <div className="space-y-4">
              {myExperiences.length === 0 ? (
                <div className="rounded-2xl border border-[#E2E6DE] bg-white p-10 text-center">
                  <p className="font-display text-lg font-semibold text-[#132A1E]">No experience listings yet</p>
                  <button
                    type="button"
                    onClick={() => setTab('create')}
                    className="mt-4 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Create Your First Experience
                  </button>
                </div>
              ) : (
                myExperiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="rounded-2xl border border-[#E2E6DE] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-semibold capitalize text-[#2D6A4F]">
                        {exp.status} · {exp.category} · {exp.destination}, {exp.state}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#132A1E] mt-1">{exp.title}</h3>
                      <p className="text-xs text-[#4A5D52] mt-1 font-mono tabular-nums">
                        ₹{exp.pricePerPerson.toLocaleString('en-IN')} / person · {exp.duration} · Max {exp.groupSize}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditExperience(exp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs font-medium text-[#132A1E]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const next: ExperienceStatus = exp.status === 'published' ? 'unpublished' : 'published';
                          await updateExperienceStatus(exp.id, next);
                          await loadHostData();
                          await onRefreshData();
                          showToast({ type: 'info', title: `Experience ${next}` });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs font-medium text-[#132A1E]"
                      >
                        {exp.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {exp.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteExperienceListing(exp.id, firebaseUser.uid);
                          await loadHostData();
                          await onRefreshData();
                          showToast({ type: 'info', title: 'Experience deleted' });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FECDCA] px-3 py-2 text-xs font-medium text-[#B42318]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Create / Edit Experience Form */}
          {tab === 'create' && (
            <form onSubmit={handleSaveExperience} className="rounded-2xl border border-[#E2E6DE] bg-white p-6 space-y-4 max-w-3xl">
              <h2 className="font-display text-xl font-semibold text-[#132A1E]">
                {editingExpId ? 'Edit Experience Listing' : 'Create New Experience'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Experience title</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={120}
                    value={eTitle}
                    onChange={(e) => setETitle(e.target.value)}
                    placeholder="e.g. Dawn Birding & Forest Kitchen Walk in Chopta"
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Destination</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={eDest}
                    onChange={(e) => setEDest(e.target.value)}
                    placeholder="Chopta / Tirthan Valley / Nongriat"
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">State / Region</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={eState}
                    onChange={(e) => setEState(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Category</label>
                  <select
                    value={eCategory}
                    onChange={(e) => setECategory(e.target.value as ExperienceCategory)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  >
                    {EXPERIENCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Difficulty level</label>
                  <select
                    value={eDifficulty}
                    onChange={(e) => setEDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  >
                    {['All Levels', 'Easy', 'Moderate', 'Challenging'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Meeting location</label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={eMeeting}
                    onChange={(e) => setEMeeting(e.target.value)}
                    placeholder="Exact or approximate meeting point"
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Description (min 20 chars)</label>
                  <textarea
                    required
                    minLength={20}
                    maxLength={2500}
                    rows={4}
                    value={eDesc}
                    onChange={(e) => setEDesc(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Duration</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={eDuration}
                    onChange={(e) => setEDuration(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Price per person (₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={250000}
                    value={ePrice}
                    onChange={(e) => setEPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Max group size</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={50}
                    value={eGroupSize}
                    onChange={(e) => setEGroupSize(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Listing status</label>
                  <select
                    value={eStatus}
                    onChange={(e) => setEStatus(e.target.value as ExperienceStatus)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="unpublished">Unpublished</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">
                    Cover photo (upload or preset path)
                  </label>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      value={ePhotoUrl}
                      onChange={(e) => setEPhotoUrl(e.target.value)}
                      className="flex-1 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[#F9FAF8]">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (ev) => {
                          const f = ev.target.files?.[0];
                          if (!f) return;
                          try {
                            const url = await uploadImageFile(f, 'experiences', firebaseUser.uid, editingExpId);
                            setEPhotoUrl(url);
                            showToast({ type: 'success', title: 'Experience image uploaded' });
                          } catch (err) {
                            showToast({
                              type: 'error',
                              title: 'Upload failed',
                              message: err instanceof Error ? err.message : 'Unable to upload.',
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">
                    Available dates (comma-separated YYYY-MM-DD)
                  </label>
                  <input
                    type="text"
                    value={eDates}
                    onChange={(e) => setEDates(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Included (comma-separated)</label>
                  <input
                    type="text"
                    value={eIncluded}
                    onChange={(e) => setEIncluded(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Not included (comma-separated)</label>
                  <input
                    type="text"
                    value={eNotIncluded}
                    onChange={(e) => setENotIncluded(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Requirements & safety info</label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={eSafety}
                    onChange={(e) => setESafety(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] p-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingExp}
                  className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132A1E]"
                >
                  {savingExp ? 'Saving...' : editingExpId ? 'Save Changes' : 'Publish Experience'}
                </button>
                {editingExpId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetExpForm();
                      setTab('experiences');
                    }}
                    className="rounded-lg border border-[#E2E6DE] px-4 py-2.5 text-sm font-medium"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Host Profile Editor */}
          {tab === 'profile' && (
            <form onSubmit={handleSaveHostProfile} className="rounded-2xl border border-[#E2E6DE] bg-white p-6 space-y-4 max-w-3xl">
              <h2 className="font-display text-xl font-semibold text-[#132A1E]">Public Host Profile & Availability</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={hName}
                    onChange={(e) => setHName(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Location / Valley</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={hLocation}
                    onChange={(e) => setHLocation(e.target.value)}
                    placeholder="Chopta & Sari Village"
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">State / Region</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={hState}
                    onChange={(e) => setHState(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Hometown</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={hHometown}
                    onChange={(e) => setHHometown(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">
                    Short introduction (10–260 chars)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={10}
                    maxLength={260}
                    value={hShortIntro}
                    onChange={(e) => setHShortIntro(e.target.value)}
                    placeholder="Mountain guide & village cook sharing quiet Kumaoni forest trails."
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">
                    About you & your local story (min 20 chars)
                  </label>
                  <textarea
                    required
                    minLength={20}
                    maxLength={2000}
                    rows={4}
                    value={hAbout}
                    onChange={(e) => setHAbout(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Languages (comma-separated)</label>
                  <input
                    type="text"
                    required
                    value={hLanguages}
                    onChange={(e) => setHLanguages(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Years of local experience</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={hYears}
                    onChange={(e) => setHYears(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Areas of expertise</label>
                  <input
                    type="text"
                    required
                    value={hExpertise}
                    onChange={(e) => setHExpertise(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Starting price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    value={hPrice}
                    onChange={(e) => setHPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-1">Availability summary</label>
                  <input
                    type="text"
                    required
                    value={hAvailability}
                    onChange={(e) => setHAvailability(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132A1E] mb-2">Available days</label>
                  <div className="flex flex-wrap gap-1.5">
                    {DAYS.map((day) => {
                      const active = hDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() =>
                            setHDays(active ? hDays.filter((d) => d !== day) : [...hDays, day])
                          }
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold border ${
                            active ? 'border-[#1B4332] bg-[#1B4332] text-white' : 'border-[#E2E6DE] bg-white text-[#4A5D52]'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {hostProfile?.verificationStatus !== 'verified' && (
                <label className="flex items-center gap-2 text-xs text-[#132A1E] pt-1">
                  <input
                    type="checkbox"
                    checked={requestVerify}
                    onChange={(e) => setRequestVerify(e.target.checked)}
                    className="rounded border-[#CBD2C4]"
                  />
                  Request Pagdandi Local Host verification review
                </label>
              )}

              <button
                type="submit"
                disabled={savingHost}
                className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132A1E]"
              >
                {savingHost ? 'Saving...' : 'Save Host Profile'}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
