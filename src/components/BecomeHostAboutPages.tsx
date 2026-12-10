import { ArrowRight, Compass, Globe2, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import type { PageView } from '@/src/types/travel';

interface BecomeHostPageProps {
  onOpenAuth: () => void;
  onNavigate: (page: PageView) => void;
}

export function BecomeHostPage({ onOpenAuth, onNavigate }: BecomeHostPageProps) {
  const { firebaseUser, userAccount, emailVerified, upgradeToHostRole } = useAuth();
  const { showToast } = useToast();

  const handleActivateHost = async () => {
    if (!firebaseUser || !emailVerified) {
      onOpenAuth();
      return;
    }
    if (userAccount?.accountType === 'host') {
      onNavigate('host-dashboard');
      return;
    }
    try {
      await upgradeToHostRole();
      showToast({
        type: 'success',
        title: 'Host Workspace Unlocked',
        message: 'Complete your local host profile and publish your first experience.',
      });
      onNavigate('host-dashboard');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Upgrade failed',
        message: err instanceof Error ? err.message : 'Unable to upgrade account.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      <section className="rounded-2xl bg-[#132A1E] text-white p-8 sm:p-12 lg:p-16">
        <p className="text-sm font-medium text-[#94B8A7]">Host With Pagdandi</p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold mt-2 max-w-3xl leading-[1.1] text-balance">
          Share your trails, kitchen, and local craft with curious travellers
        </h1>
        <p className="mt-4 max-w-2xl text-base text-[#E2E6DE] leading-relaxed">
          Whether you guide mountain footpaths in Uttarakhand, forage wild greens in Kumaon, paddle turquoise creeks in Meghalaya, or host heritage walks anywhere in the world — you set your schedule, group size, and pricing.
        </p>
        <div className="mt-8">
          <button
            type="button"
            onClick={handleActivateHost}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C86D2D] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#A85720] transition-colors"
          >
            {userAccount?.accountType === 'host'
              ? 'Open Host Workspace'
              : firebaseUser && emailVerified
              ? 'Upgrade My Account to Local Host'
              : 'Sign Up as a Local Host'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6">
          <Compass className="w-6 h-6 text-[#2D6A4F] mb-3" />
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Complete Creative Control</h2>
          <p className="text-sm text-[#4A5D52] mt-2 leading-relaxed">
            Design experiences around what you genuinely love — hidden waterfalls, village meals, photography walks, or multi-day treks.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6">
          <Users className="w-6 h-6 text-[#2D6A4F] mb-3" />
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Request-Based Bookings</h2>
          <p className="text-sm text-[#4A5D52] mt-2 leading-relaxed">
            Review every traveller inquiry, chat beforehand in real time, accept or suggest alternate dates, and host only groups that fit.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6">
          <ShieldCheck className="w-6 h-6 text-[#2D6A4F] mb-3" />
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Verified Community Trust</h2>
          <p className="text-sm text-[#4A5D52] mt-2 leading-relaxed">
            Apply for Pagdandi host verification once your profile is complete, and earn reviews strictly from completed experiences.
          </p>
        </div>
      </section>
    </div>
  );
}

export function AboutPage({ onNavigate }: { onNavigate: (page: PageView) => void }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div>
        <p className="text-sm font-medium text-[#2D6A4F]">About Pagdandi</p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#132A1E] mt-2 tracking-tight text-balance">
          Travel like a local, explore beyond the ordinary.
        </h1>
        <p className="mt-4 text-base text-[#4A5D52] leading-relaxed">
          Pagdandi (Hindi for a narrow mountain footpath) was built to shift travel away from rushed checklists toward human connection. Starting in Uttarakhand, Himachal Pradesh, and Meghalaya — and architected to welcome communities worldwide — we connect mindful travellers directly with people who live in and care for each destination.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6">
          <Globe2 className="w-6 h-6 text-[#2D6A4F] mb-3" />
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Rooted in India, Built to Scale</h2>
          <p className="text-sm text-[#4A5D52] mt-2 leading-relaxed">
            Our initial focus highlights Chopta, Munsiyari, Chakrata, Kanatal, Tehri, Tirthan Valley, Jibhi, Spiti, Mawlynnong, Dawki, and Nongriat — with open regional data models ready for any village or town globally.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6">
          <ShieldCheck className="w-6 h-6 text-[#2D6A4F] mb-3" />
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Transparent MVP Arrangements</h2>
          <p className="text-sm text-[#4A5D52] mt-2 leading-relaxed">
            In this MVP release, Pagdandi handles discovery, booking requests, real-time messaging, and verified reviews without taking online payment processing. Travellers and hosts settle payments directly.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('hosts')}
          className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132A1E]"
        >
          Find Local Hosts
        </button>
        <button
          type="button"
          onClick={() => onNavigate('experiences')}
          className="rounded-lg border border-[#CBD2C4] bg-white px-5 py-2.5 text-sm font-semibold text-[#132A1E]"
        >
          Browse Experiences
        </button>
      </div>
    </div>
  );
}
