import React, { useState } from 'react';
import { X, MapPin, Clock, Users, ShieldAlert, Star, Check, Minus, MessageSquare, Heart } from 'lucide-react';
import { VisualMedia } from '@/src/components/VisualMedia';
import type { Experience, HostProfile, Review } from '@/src/types/travel';

interface ExperienceDetailModalProps {
  experience: Experience | null;
  host: HostProfile | null;
  reviews: Review[];
  isSaved: boolean;
  onClose: () => void;
  onViewHost: (host: HostProfile) => void;
  onMessageHost: (host: HostProfile, experienceTitle: string) => void;
  onToggleFavorite: (exp: Experience) => void;
  onSubmitBooking: (params: {
    experience: Experience;
    preferredDate: string;
    travellersCount: number;
    message: string;
  }) => Promise<void>;
}

export function ExperienceDetailModal({
  experience,
  host,
  reviews,
  isSaved,
  onClose,
  onViewHost,
  onMessageHost,
  onToggleFavorite,
  onSubmitBooking,
}: ExperienceDetailModalProps) {
  const [preferredDate, setPreferredDate] = useState(
    experience?.availableDates?.[0] || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );
  const [travellersCount, setTravellersCount] = useState(2);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!experience) return null;

  const expReviews = reviews.filter((r) => r.experienceId === experience.id);
  const totalEstimate = experience.pricePerPerson * travellersCount;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!preferredDate) {
      setErrorMsg('Please pick a preferred date.');
      return;
    }
    if (message.trim().length < 2) {
      setErrorMsg('Please write a brief introduction or note for your local host.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitBooking({
        experience,
        preferredDate,
        travellersCount,
        message: message.trim(),
      });
      setMessage('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={experience.title}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/55 p-4 sm:p-6 backdrop-blur-xs"
    >
      <div className="mx-auto max-w-4xl rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden shadow-2xl my-4">
        <div className="relative h-64 sm:h-80 bg-[#F1F3EF]">
          <VisualMedia
            src={experience.photos[0]}
            alt={experience.title}
            fallbackLabel={`${experience.destination}, ${experience.state}`}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close experience details"
            className="absolute top-4 right-4 rounded-lg bg-white/95 p-2 text-[#132A1E] shadow-sm hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(experience)}
            aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
            className="absolute top-4 right-16 rounded-lg bg-white/95 p-2 text-[#132A1E] shadow-sm hover:bg-white"
          >
            <Heart className={`w-5 h-5 ${isSaved ? 'fill-[#C86D2D] text-[#C86D2D]' : ''}`} />
          </button>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: Details */}
          <div className="lg:col-span-3 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#2D6A4F]">
                {experience.category} · {experience.difficultyLevel}
                {experience.isDemo ? ' · Sample Demo Experience' : ''}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#132A1E] mt-1">
                {experience.title}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#4A5D52]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  {experience.destination}, {experience.state}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  {experience.duration}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Up to {experience.groupSize} travellers
                </span>
              </div>
            </div>

            <div className="border-t border-[#E2E6DE] pt-5">
              <h3 className="text-sm font-semibold text-[#132A1E]">About this experience</h3>
              <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed whitespace-pre-line">
                {experience.description}
              </p>
              <p className="mt-3 text-xs text-[#4A5D52]">
                <span className="font-semibold text-[#132A1E]">Meeting point:</span> {experience.meetingLocation}
              </p>
            </div>

            {(experience.included?.length || experience.notIncluded?.length) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E2E6DE] pt-5">
                {experience.included && experience.included.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-[#132A1E] mb-2">What is included</h4>
                    <ul className="space-y-1.5 text-xs text-[#4A5D52]">
                      {experience.included.map((item) => (
                        <li key={item} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {experience.notIncluded && experience.notIncluded.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-[#132A1E] mb-2">Not included</h4>
                    <ul className="space-y-1.5 text-xs text-[#4A5D52]">
                      {experience.notIncluded.map((item) => (
                        <li key={item} className="flex items-start gap-1.5">
                          <Minus className="w-3.5 h-3.5 text-[#4A5D52] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {experience.safetyInfo && (
              <div className="rounded-xl border border-[#E2E6DE] bg-[#F9FAF8] p-4 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#C86D2D] shrink-0 mt-0.5" />
                <div className="text-xs text-[#4A5D52] leading-relaxed">
                  <span className="font-semibold text-[#132A1E] block mb-0.5">Preparation & Safety</span>
                  {experience.safetyInfo}
                </div>
              </div>
            )}

            {/* Host summary */}
            {host && (
              <div className="rounded-xl border border-[#E2E6DE] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-[#E2E6DE]">
                    <VisualMedia
                      src={host.photoURL}
                      alt={host.fullName}
                      variant="avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#132A1E] truncate">Hosted by {host.fullName}</p>
                    <p className="text-xs text-[#4A5D52] truncate">
                      {host.languages.join(' · ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewHost(host);
                    }}
                    className="rounded-lg border border-[#E2E6DE] px-3 py-1.5 text-xs font-medium text-[#132A1E] hover:bg-[#F9FAF8]"
                  >
                    Host Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onMessageHost(host, experience.title);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6DE] px-3 py-1.5 text-xs font-medium text-[#1B4332] hover:bg-[#F1F3EF]"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message
                  </button>
                </div>
              </div>
            )}

            {/* Reviews */}
            {expReviews.length > 0 && (
              <div className="border-t border-[#E2E6DE] pt-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#132A1E]">
                  Recent Reviews ({expReviews.length})
                </h3>
                {expReviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E2E6DE] p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#132A1E]">{r.travellerName}</span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#132A1E]">
                        <Star className="w-3 h-3 fill-[#C86D2D] text-[#C86D2D]" />
                        {r.overallRating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-[#4A5D52] mt-1.5 leading-relaxed">{r.feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Booking Request Form */}
          <div className="lg:col-span-2">
            <form
              onSubmit={handleBook}
              className="rounded-2xl border border-[#E2E6DE] bg-[#F9FAF8] p-5 space-y-4 sticky top-6"
            >
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-2xl font-semibold text-[#132A1E] tabular-nums">
                    ₹{experience.pricePerPerson.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-[#4A5D52]"> / person</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#132A1E] tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#C86D2D] text-[#C86D2D]" />
                  {experience.rating > 0 ? experience.rating.toFixed(1) : 'New'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#132A1E] mb-1">Preferred date</label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-sm text-[#132A1E]"
                />
                {experience.availableDates && experience.availableDates.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {experience.availableDates.slice(0, 4).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPreferredDate(d)}
                        className={`rounded-md px-2 py-1 text-[11px] font-mono tabular-nums border ${
                          preferredDate === d
                            ? 'border-[#1B4332] bg-[#1B4332] text-white'
                            : 'border-[#E2E6DE] bg-white text-[#4A5D52]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#132A1E] mb-1">
                  Number of travellers (max {experience.groupSize})
                </label>
                <input
                  type="number"
                  min={1}
                  max={experience.groupSize}
                  required
                  value={travellersCount}
                  onChange={(e) =>
                    setTravellersCount(Math.max(1, Math.min(experience.groupSize, Number(e.target.value) || 1)))
                  }
                  className="w-full rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#132A1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#132A1E] mb-1">
                  Personalised message to host
                </label>
                <textarea
                  required
                  minLength={2}
                  maxLength={1000}
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your walking pace, dietary needs, or questions..."
                  className="w-full rounded-lg border border-[#E2E6DE] bg-white p-3 text-sm text-[#132A1E]"
                />
              </div>

              <div className="border-t border-[#E2E6DE] pt-3 flex items-center justify-between text-sm">
                <span className="text-[#4A5D52]">Estimated total</span>
                <span className="font-mono font-semibold text-[#132A1E] tabular-nums">
                  ₹{totalEstimate.toLocaleString('en-IN')}
                </span>
              </div>

              <p className="text-[11px] text-[#4A5D52] leading-relaxed rounded-lg bg-white border border-[#E2E6DE] p-2.5">
                No online charge today. Payment arrangements are handled directly between you and the local host once your request is accepted.
              </p>

              {errorMsg && <p className="text-xs text-[#B42318]">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white hover:bg-[#132A1E] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending Request...' : 'Send Booking Request'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
