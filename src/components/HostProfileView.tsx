import React, { useState } from 'react';
import { ArrowLeft, Calendar, Flag, Heart, Languages, MapPin, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { VisualMedia } from '@/src/components/VisualMedia';
import type { Experience, HostProfile, Review } from '@/src/types/travel';

interface HostProfileViewProps {
  host: HostProfile;
  hostExperiences: Experience[];
  reviews: Review[];
  isSaved: boolean;
  onBack: () => void;
  onConnect: (host: HostProfile) => void;
  onSelectExperience: (exp: Experience) => void;
  onToggleFavorite: (host: HostProfile) => void;
  onSubmitReport: (reason: string, details: string) => Promise<void>;
}

export function HostProfileView({
  host,
  hostExperiences,
  reviews,
  isSaved,
  onBack,
  onConnect,
  onSelectExperience,
  onToggleFavorite,
  onSubmitReport,
}: HostProfileViewProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate profile information');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const hostReviews = reviews.filter((r) => r.hostUid === host.uid);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportDetails.trim().length < 10) return;
    setReporting(true);
    try {
      await onSubmitReport(reportReason, reportDetails.trim());
      setReportOpen(false);
      setReportDetails('');
    } finally {
      setReporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A5D52] hover:text-[#132A1E] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Local Hosts
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Host Identity Card */}
        <aside className="rounded-2xl border border-[#E2E6DE] bg-white p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-[#E2E6DE] shrink-0">
              <VisualMedia
                src={host.photoURL}
                alt={host.fullName}
                variant="avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#132A1E]">{host.fullName}</h1>
              <p className="flex items-center gap-1 text-xs text-[#4A5D52] mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" />
                {host.location}, {host.state}
              </p>
              <p className="text-xs font-medium text-[#2D6A4F] mt-1 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {host.isDemo
                  ? 'Sample Demo Profile'
                  : host.verificationStatus === 'verified'
                  ? 'Verified Local Host'
                  : host.verificationStatus === 'pending'
                  ? 'Verification Under Review'
                  : 'Community Host'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 border-y border-[#E2E6DE] py-4 text-center">
            <div>
              <p className="font-mono text-lg font-semibold text-[#132A1E] tabular-nums">
                {host.rating > 0 ? host.rating.toFixed(1) : '—'}
              </p>
              <p className="text-xs text-[#4A5D52]">Rating</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-[#132A1E] tabular-nums">{host.yearsExperience}</p>
              <p className="text-xs text-[#4A5D52]">Years Local</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-[#132A1E] tabular-nums">{hostExperiences.length}</p>
              <p className="text-xs text-[#4A5D52]">Experiences</p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-[#4A5D52]">
            {host.hometown && (
              <p>
                <span className="font-semibold text-[#132A1E]">Hometown:</span> {host.hometown}
              </p>
            )}
            <p className="flex items-start gap-1.5">
              <Languages className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
              <span>
                <span className="font-semibold text-[#132A1E]">Speaks:</span> {host.languages.join(', ')}
              </span>
            </p>
            <p className="flex items-start gap-1.5">
              <Calendar className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
              <span>
                <span className="font-semibold text-[#132A1E]">Availability:</span> {host.availability}
              </span>
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => onConnect(host)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132A1E] transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              Message & Connect
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onToggleFavorite(host)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs font-medium text-[#132A1E] hover:bg-[#F9FAF8]"
              >
                <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#C86D2D] text-[#C86D2D]' : ''}`} />
                {isSaved ? 'Saved' : 'Save Host'}
              </button>
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs font-medium text-[#4A5D52] hover:text-[#B42318]"
              >
                <Flag className="w-3.5 h-3.5" />
                Report
              </button>
            </div>
          </div>

          {reportOpen && (
            <form onSubmit={handleReportSubmit} className="rounded-xl border border-[#E2E6DE] bg-[#F9FAF8] p-4 space-y-3">
              <p className="text-xs font-semibold text-[#132A1E]">Report Host Profile</p>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-lg border border-[#E2E6DE] bg-white px-2.5 py-2 text-xs text-[#132A1E]"
              >
                <option value="Inaccurate profile information">Inaccurate profile information</option>
                <option value="Safety concern">Safety concern</option>
                <option value="Unresponsive or spam">Unresponsive or spam</option>
              </select>
              <textarea
                required
                minLength={10}
                maxLength={1000}
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe what should be reviewed (minimum 10 characters)..."
                className="w-full rounded-lg border border-[#E2E6DE] bg-white p-2.5 text-xs text-[#132A1E]"
              />
              <button
                type="submit"
                disabled={reporting}
                className="w-full rounded-lg bg-[#B42318] px-3 py-2 text-xs font-semibold text-white hover:bg-[#912018]"
              >
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </form>
          )}
        </aside>

        {/* Right Column: Story, Expertise, Experiences, Reviews */}
        <div className="lg:col-span-2 space-y-8">
          <section className="rounded-2xl border border-[#E2E6DE] bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-[#132A1E]">About {host.fullName}</h2>
            <p className="mt-3 text-sm text-[#4A5D52] leading-relaxed whitespace-pre-line">{host.about}</p>

            <div className="mt-6 pt-5 border-t border-[#E2E6DE] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-[#132A1E]">Areas of expertise</p>
                <p className="text-sm text-[#4A5D52] mt-1">{host.expertise.join(' · ')}</p>
              </div>
              {host.interests && host.interests.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#132A1E]">Personal interests</p>
                  <p className="text-sm text-[#4A5D52] mt-1">{host.interests.join(' · ')}</p>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-[#132A1E] mb-4">
              Experiences hosted ({hostExperiences.length})
            </h2>
            {hostExperiences.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E6DE] bg-white p-8 text-center text-sm text-[#4A5D52]">
                This host hasn’t published any experiences yet. Use “Message & Connect” to plan a custom itinerary.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {hostExperiences.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectExperience(exp)}
                    className="text-left rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="aspect-[4/3] w-full bg-[#F1F3EF]">
                      <VisualMedia
                        src={exp.photos[0]}
                        alt={exp.title}
                        fallbackLabel={exp.destination}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-[#4A5D52]">
                        {exp.category} · {exp.duration}
                      </p>
                      <h3 className="font-display text-base font-semibold text-[#132A1E] mt-1">{exp.title}</h3>
                      <p className="font-mono text-sm font-semibold text-[#132A1E] mt-3 tabular-nums">
                        ₹{exp.pricePerPerson.toLocaleString('en-IN')}{' '}
                        <span className="font-sans text-xs font-normal text-[#4A5D52]">/ person</span>
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-[#132A1E] mb-4">
              Traveller Reviews ({hostReviews.length})
            </h2>
            {hostReviews.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6 text-sm text-[#4A5D52]">
                No verified reviews yet for this host.
              </div>
            ) : (
              <div className="space-y-4">
                {hostReviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-[#E2E6DE] bg-white p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#132A1E]">{rev.travellerName}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#132A1E] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#C86D2D] text-[#C86D2D]" />
                        {rev.overallRating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5D52] mt-0.5">{rev.experienceTitle}</p>
                    <p className="text-sm text-[#132A1E] mt-3 leading-relaxed">{rev.feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
