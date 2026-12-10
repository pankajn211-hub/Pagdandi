import React, { useState } from 'react';
import { Bell, Calendar, CheckCircle2, Compass, Heart, MessageSquare, Star, Upload, XCircle } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  markNotificationRead,
  submitVerifiedReview,
  updateBookingStatus,
  updateTravellerProfile,
  uploadImageFile,
} from '@/src/services/travelService';
import { VisualMedia } from '@/src/components/VisualMedia';
import type { Booking, Favorite, NotificationItem, PageView, Review } from '@/src/types/travel';

interface TravellerDashboardProps {
  bookings: Booking[];
  reviews: Review[];
  favorites: Favorite[];
  notifications: NotificationItem[];
  onRefreshData: () => Promise<void>;
  onNavigate: (page: PageView) => void;
}

export function TravellerDashboard({
  bookings,
  reviews,
  favorites,
  notifications,
  onRefreshData,
  onNavigate,
}: TravellerDashboardProps) {
  const { firebaseUser, userAccount, refreshAuthAndProfile, upgradeToHostRole } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'bookings' | 'profile' | 'notifications' | 'reviews'>('bookings');

  // Profile state
  const [fullName, setFullName] = useState(userAccount?.fullName || '');
  const [homeLocation, setHomeLocation] = useState(userAccount?.homeLocation || '');
  const [travelStyle, setTravelStyle] = useState(userAccount?.travelStyle || 'Slow & Local');
  const [bio, setBio] = useState(userAccount?.bio || '');
  const [interestsText, setInterestsText] = useState((userAccount?.travelInterests || []).join(', '));
  const [favDestText, setFavDestText] = useState((userAccount?.favouriteDestinations || []).join(', '));
  const [photoURL, setPhotoURL] = useState(userAccount?.photoURL || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Review modal state
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [overallRating, setOverallRating] = useState(5);
  const [experienceQuality, setExperienceQuality] = useState(5);
  const [hostBehaviour, setHostBehaviour] = useState(5);
  const [valueForMoney, setValueForMoney] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!firebaseUser || !userAccount) return null;

  const myReviews = reviews.filter((r) => r.travellerUid === firebaseUser.uid);
  const reviewedBookingIds = new Set(myReviews.map((r) => r.bookingId));

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file, 'profiles', firebaseUser.uid);
      setPhotoURL(url);
      showToast({ type: 'success', title: 'Photo uploaded', message: 'Save your profile to apply.' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Upload failed',
        message: err instanceof Error ? err.message : 'Unable to upload photo.',
      });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast({ type: 'error', title: 'Invalid name', message: 'Name must be at least 2 characters.' });
      return;
    }
    setSavingProfile(true);
    try {
      await updateTravellerProfile(firebaseUser.uid, {
        fullName,
        bio,
        homeLocation,
        travelStyle,
        travelInterests: interestsText.split(',').map((s) => s.trim()).filter(Boolean),
        favouriteDestinations: favDestText.split(',').map((s) => s.trim()).filter(Boolean),
        photoURL: photoURL || undefined,
      });
      await refreshAuthAndProfile();
      showToast({ type: 'success', title: 'Profile updated', message: 'Your traveller details are saved.' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Could not update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelBooking = async (booking: Booking) => {
    try {
      await updateBookingStatus({
        booking,
        nextStatus: 'cancelled',
        actorUid: firebaseUser.uid,
        actorName: userAccount.fullName,
      });
      await onRefreshData();
      showToast({ type: 'info', title: 'Booking cancelled' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action failed',
        message: err instanceof Error ? err.message : 'Could not cancel booking.',
      });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking || feedback.trim().length < 10) return;
    setSubmittingReview(true);
    try {
      await submitVerifiedReview({
        booking: reviewBooking,
        traveller: {
          uid: firebaseUser.uid,
          fullName: userAccount.fullName,
          photoURL: userAccount.photoURL,
        },
        overallRating,
        experienceQuality,
        hostBehaviour,
        valueForMoney,
        feedback,
      });
      setReviewBooking(null);
      setFeedback('');
      await onRefreshData();
      showToast({ type: 'success', title: 'Review published', message: 'Thank you for sharing your experience.' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Review failed',
        message: err instanceof Error ? err.message : 'Could not publish review.',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-[#E2E6DE] shrink-0">
            <VisualMedia
              src={userAccount.photoURL}
              alt={userAccount.fullName}
              variant="avatar"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-xs font-medium text-[#2D6A4F]">Traveller Dashboard</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#132A1E]">
              {userAccount.fullName}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6DE] bg-white px-3.5 py-2 text-xs font-semibold text-[#132A1E] hover:bg-[#F9FAF8]"
          >
            <Heart className="w-3.5 h-3.5 text-[#C86D2D]" />
            Saved ({favorites.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6DE] bg-white px-3.5 py-2 text-xs font-semibold text-[#132A1E] hover:bg-[#F9FAF8]"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#2D6A4F]" />
            Messages
          </button>
          {userAccount.accountType === 'host' ? (
            <button
              type="button"
              onClick={() => onNavigate('host-dashboard')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132A1E]"
            >
              <Compass className="w-3.5 h-3.5" />
              Host Workspace
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await upgradeToHostRole();
                showToast({ type: 'success', title: 'Upgraded to Local Host' });
                onNavigate('host-dashboard');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C86D2D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A85720]"
            >
              Become a Host
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E2E6DE] pb-3 mb-6">
        {[
          { id: 'bookings', label: `Bookings (${bookings.length})` },
          { id: 'profile', label: 'My Profile & Settings' },
          { id: 'notifications', label: `Notifications${unreadNotifs ? ` (${unreadNotifs})` : ''}` },
          { id: 'reviews', label: `Reviews (${myReviews.length})` },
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

      {/* Bookings Tab */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E6DE] bg-white p-10 text-center">
              <Calendar className="w-7 h-7 text-[#2D6A4F] mx-auto mb-2" />
              <h2 className="font-display text-lg font-semibold text-[#132A1E]">No booking requests yet</h2>
              <p className="text-sm text-[#4A5D52] mt-1">
                Browse local experiences and send a request to connect with a host.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('experiences')}
                className="mt-4 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
              >
                Explore Experiences
              </button>
            </div>
          ) : (
            bookings.map((bk) => {
              const canCancel = bk.status === 'pending' || bk.status === 'accepted';
              const canReview = bk.status === 'completed' && !reviewedBookingIds.has(bk.id);
              return (
                <div
                  key={bk.id}
                  className="rounded-2xl border border-[#E2E6DE] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold capitalize text-[#132A1E]">Status: {bk.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#4A5D52]">Date: {bk.preferredDate}</span>
                      {bk.suggestedDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C86D2D] font-medium">
                            Suggested: {bk.suggestedDate}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#132A1E] mt-1">
                      {bk.experienceTitle}
                    </h3>
                    <p className="text-xs text-[#4A5D52] mt-1">
                      Host: {bk.hostName} · {bk.destination} · {bk.travellersCount} travellers ·{' '}
                      <span className="font-mono tabular-nums font-semibold text-[#132A1E]">
                        ₹{bk.totalEstimate.toLocaleString('en-IN')}
                      </span>{' '}
                      (direct settlement)
                    </p>
                    {bk.hostNote && (
                      <p className="mt-2 text-xs text-[#132A1E] bg-[#F9FAF8] border border-[#E2E6DE] rounded-lg px-3 py-2">
                        Host note: {bk.hostNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(bk)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2]"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Request
                      </button>
                    )}
                    {canReview && (
                      <button
                        type="button"
                        onClick={() => setReviewBooking(bk)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#C86D2D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A85720]"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Write Review
                      </button>
                    )}
                    {bk.status === 'completed' && reviewedBookingIds.has(bk.id) && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2D6A4F]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Reviewed
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="rounded-2xl border border-[#E2E6DE] bg-white p-6 space-y-4 max-w-2xl">
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Traveller Profile</h2>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-[#E2E6DE]">
              <VisualMedia src={photoURL} alt={fullName} variant="avatar" className="w-full h-full object-cover" />
            </div>
            <label className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6DE] px-3.5 py-2 text-xs font-semibold text-[#132A1E] hover:bg-[#F9FAF8] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#132A1E] mb-1">Full name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm text-[#132A1E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#132A1E] mb-1">Home location</label>
              <input
                type="text"
                maxLength={120}
                value={homeLocation}
                onChange={(e) => setHomeLocation(e.target.value)}
                placeholder="Bengaluru / Delhi / Mumbai"
                className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm text-[#132A1E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#132A1E] mb-1">Travel style</label>
            <input
              type="text"
              maxLength={80}
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value)}
              placeholder="Slow travel, mountain walks, local food"
              className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm text-[#132A1E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#132A1E] mb-1">Short bio</label>
            <textarea
              rows={3}
              maxLength={800}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell local hosts a little about what draws you to offbeat places..."
              className="w-full rounded-lg border border-[#E2E6DE] p-3 text-sm text-[#132A1E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#132A1E] mb-1">Travel interests (comma-separated)</label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Trekking, Folk Food, Birding"
                className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm text-[#132A1E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#132A1E] mb-1">Favourite destinations</label>
              <input
                type="text"
                value={favDestText}
                onChange={(e) => setFavDestText(e.target.value)}
                placeholder="Chopta, Tirthan Valley, Nongriat"
                className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm text-[#132A1E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132A1E] disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Traveller Profile'}
          </button>
        </form>
      )}

      {/* Notifications Tab */}
      {tab === 'notifications' && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E6DE] bg-white p-10 text-center text-sm text-[#4A5D52]">
              <Bell className="w-6 h-6 text-[#2D6A4F] mx-auto mb-2" />
              You have no notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${
                  n.read ? 'border-[#E2E6DE] bg-white' : 'border-[#2D6A4F] bg-[#F1F3EF]'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-[#132A1E]">{n.title}</p>
                  <p className="text-xs text-[#4A5D52] mt-0.5">{n.body}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={async () => {
                      await markNotificationRead(n.id);
                    }}
                    className="rounded-lg border border-[#CBD2C4] bg-white px-3 py-1.5 text-xs font-medium text-[#132A1E] shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Reviews Tab */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {myReviews.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E6DE] bg-white p-10 text-center text-sm text-[#4A5D52]">
              Once a host marks your experience completed, you can submit a verified review from your Bookings tab.
            </div>
          ) : (
            myReviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-[#E2E6DE] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-[#132A1E]">{r.experienceTitle}</h3>
                  <span className="font-mono text-sm font-semibold text-[#C86D2D] tabular-nums">
                    {r.overallRating.toFixed(1)} / 5
                  </span>
                </div>
                <p className="text-xs text-[#4A5D52] mt-1">
                  Quality: {r.experienceQuality}/5 · Host: {r.hostBehaviour}/5 · Value: {r.valueForMoney}/5
                </p>
                <p className="text-sm text-[#132A1E] mt-3 leading-relaxed">{r.feedback}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Review Submission Modal */}
      {reviewBooking && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleSubmitReview} className="max-w-md w-full rounded-2xl border border-[#E2E6DE] bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#132A1E]">
              Review: {reviewBooking.experienceTitle}
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Overall Rating', val: overallRating, set: setOverallRating },
                { label: 'Experience Quality', val: experienceQuality, set: setExperienceQuality },
                { label: 'Host Behaviour', val: hostBehaviour, set: setHostBehaviour },
                { label: 'Value for Money', val: valueForMoney, set: setValueForMoney },
              ].map((field) => (
                <div key={field.label}>
                  <label className="block font-semibold text-[#132A1E] mb-1">{field.label}</label>
                  <select
                    value={field.val}
                    onChange={(e) => field.set(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2E6DE] px-2.5 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#132A1E] mb-1">Written feedback</label>
              <textarea
                required
                minLength={10}
                maxLength={1200}
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share what made the trail, food, or local host memorable (min 10 characters)..."
                className="w-full rounded-lg border border-[#E2E6DE] p-3 text-sm text-[#132A1E]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="flex-1 rounded-lg border border-[#E2E6DE] py-2.5 text-sm font-medium text-[#132A1E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className="flex-1 rounded-lg bg-[#1B4332] py-2.5 text-sm font-semibold text-white"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
