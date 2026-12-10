import React, { useState } from 'react';
import { ArrowRight, MapPin, Search, Star } from 'lucide-react';
import { DEMO_DESTINATIONS, DEMO_REVIEWS, HERO_IMAGE } from '@/src/data/demoCatalog';
import { VisualMedia } from '@/src/components/VisualMedia';
import type { DestinationItem, Experience, PageView } from '@/src/types/travel';

interface HomePageProps {
  experiences: Experience[];
  onSearchDestination: (query: string) => void;
  onSelectDestination: (dest: DestinationItem) => void;
  onSelectExperience: (exp: Experience) => void;
  onNavigate: (page: PageView) => void;
}

export function HomePage({
  experiences,
  onSearchDestination,
  onSelectDestination,
  onSelectExperience,
  onNavigate,
}: HomePageProps) {
  const [heroQuery, setHeroQuery] = useState('');

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchDestination(heroQuery.trim());
  };

  // Pick 6 featured experiences across diverse categories
  const featuredExperiences = experiences.filter((e) => e.status === 'published').slice(0, 6);

  return (
    <div className="bg-[#F9FAF8]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0D1F16] text-white">
        <div className="absolute inset-0">
          <VisualMedia
            src={HERO_IMAGE}
            alt="Winding stone footpath through misty Uttarakhand Himalayan cedar valley"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1F16]/90 via-[#0D1F16]/55 to-[#0D1F16]/35" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="max-w-3xl">
            <p className="text-sm font-medium tracking-wide text-[#E2E6DE] mb-4">
              Uttarakhand · Himachal Pradesh · Meghalaya · Beyond
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-balance">
              Don’t Just Visit. Experience Like a Local.
            </h1>
            <p className="mt-5 max-w-2xl text-base sm:text-lg text-[#E2E6DE] leading-relaxed">
              Discover hidden places, authentic cuisines, and unforgettable experiences through the people who call these destinations home.
            </p>

            {/* Destination Search Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="mt-8 flex flex-col sm:flex-row gap-2.5 rounded-xl bg-white p-2 shadow-xl max-w-2xl"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="w-5 h-5 text-[#4A5D52] shrink-0" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search Chopta, Tirthan Valley, Nongriat, or Munsiyari..."
                  aria-label="Search by destination"
                  className="w-full bg-transparent py-2.5 text-sm text-[#132A1E] placeholder:text-[#4A5D52]/75 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white hover:bg-[#132A1E] transition-colors whitespace-nowrap shrink-0"
              >
                Explore
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('hosts')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-xs hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                Find Local Hosts
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('become-host')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C86D2D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#A85720] transition-colors whitespace-nowrap"
              >
                Become a Host
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-medium text-[#2D6A4F]">Curated Regions</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#132A1E] mt-1 tracking-tight">
              Places shaped by local rhythm
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:text-[#132A1E] whitespace-nowrap"
          >
            View all destinations
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {DEMO_DESTINATIONS.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => onSelectDestination(dest)}
              className="group text-left rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F3EF]">
                <VisualMedia
                  src={dest.imageUrl}
                  alt={`${dest.name} — ${dest.regionLabel}`}
                  fallbackLabel={dest.regionLabel}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-[#4A5D52]">{dest.regionLabel}</p>
                <h3 className="font-display text-xl font-semibold text-[#132A1E] mt-1">{dest.name}</h3>
                <p className="text-sm text-[#4A5D52] mt-2 line-clamp-2 leading-relaxed">{dest.tagline}</p>
                <p className="text-xs text-[#2D6A4F] font-medium mt-3 truncate">{dest.hostCountLabel}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-[#E2E6DE] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#2D6A4F]">How Pagdandi Works</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#132A1E] mt-1 tracking-tight text-balance">
              Travel like a local, explore beyond the ordinary
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <div className="pt-4 border-t border-[#E2E6DE]">
              <span className="font-mono text-sm font-medium text-[#C86D2D] tabular-nums">01.</span>
              <h3 className="font-display text-xl font-semibold text-[#132A1E] mt-2">Discover</h3>
              <p className="text-sm text-[#4A5D52] mt-2.5 leading-relaxed">
                Find unexplored mountain villages, local naturalists, home kitchens, and cultural experiences across India.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E2E6DE]">
              <span className="font-mono text-sm font-medium text-[#C86D2D] tabular-nums">02.</span>
              <h3 className="font-display text-xl font-semibold text-[#132A1E] mt-2">Connect</h3>
              <p className="text-sm text-[#4A5D52] mt-2.5 leading-relaxed">
                Message local hosts directly, share your travel pace and dates, and send a personalised booking request.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E2E6DE]">
              <span className="font-mono text-sm font-medium text-[#C86D2D] tabular-nums">03.</span>
              <h3 className="font-display text-xl font-semibold text-[#132A1E] mt-2">Experience</h3>
              <p className="text-sm text-[#4A5D52] mt-2.5 leading-relaxed">
                Explore trails, cuisines, crafts, and community stories firsthand with people who belong to the landscape.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Local Experiences */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-medium text-[#2D6A4F]">Featured Experiences</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#132A1E] mt-1 tracking-tight">
              Walks, kitchens, and quiet trails
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('experiences')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:text-[#132A1E] whitespace-nowrap"
          >
            Browse all experiences
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredExperiences.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => onSelectExperience(exp)}
              className="group text-left rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F3EF]">
                <VisualMedia
                  src={exp.photos[0]}
                  alt={exp.title}
                  fallbackLabel={`${exp.destination}, ${exp.state}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-[#4A5D52]">
                    <span>{exp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.duration}</span>
                    {exp.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Demo Listing</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#132A1E] mt-1.5 leading-snug">
                    {exp.title}
                  </h3>
                  <p className="flex items-center gap-1 text-xs text-[#4A5D52] mt-2">
                    <MapPin className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                    <span>
                      {exp.destination}, {exp.state}
                    </span>
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#E2E6DE] flex items-center justify-between text-sm">
                  <span className="font-mono font-semibold text-[#132A1E] tabular-nums">
                    ₹{exp.pricePerPerson.toLocaleString('en-IN')}{' '}
                    <span className="font-sans text-xs font-normal text-[#4A5D52]">/ person</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#132A1E] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#C86D2D] text-[#C86D2D]" />
                    {exp.rating > 0 ? exp.rating.toFixed(1) : 'New'}
                    {exp.reviewCount > 0 && <span className="text-[#4A5D52]">({exp.reviewCount})</span>}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Become a Local Host Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#132A1E] text-white p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#94B8A7]">Share Your Home Region</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold mt-2 tracking-tight text-balance">
              Know the hidden valleys, family kitchens, or trails of your hometown?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#E2E6DE] leading-relaxed">
              Create your local host profile, publish small-group experiences on your own schedule, and welcome mindful travellers directly.
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('become-host')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C86D2D] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#A85720] transition-colors whitespace-nowrap"
            >
              Become a Local Host
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-[#E2E6DE] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-sm font-medium text-[#2D6A4F]">Community Notes</p>
            <h2 className="font-display text-3xl font-semibold text-[#132A1E] mt-1 tracking-tight">
              Stories from recent trails
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_REVIEWS.map((rev) => (
              <article key={rev.id} className="rounded-2xl border border-[#E2E6DE] bg-[#F9FAF8] p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-[#C86D2D] mb-3">
                    <Star className="w-4 h-4 fill-[#C86D2D]" />
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#132A1E]">
                      {rev.overallRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#4A5D52] ml-1">· Demo Story</span>
                  </div>
                  <p className="text-sm text-[#132A1E] leading-relaxed">“{rev.feedback}”</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#E2E6DE]">
                  <p className="text-sm font-semibold text-[#132A1E]">{rev.travellerName}</p>
                  <p className="text-xs text-[#4A5D52] mt-0.5">{rev.experienceTitle}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E6DE] bg-[#F9FAF8]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-xl font-semibold text-[#132A1E]">Pagdandi</p>
            <p className="text-xs text-[#4A5D52] mt-1">
              Travel like a local, explore beyond the ordinary. Focused on Uttarakhand, Himachal, Meghalaya & global community trails.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#4A5D52]">
            <button type="button" onClick={() => onNavigate('explore')} className="hover:text-[#132A1E]">
              Explore
            </button>
            <button type="button" onClick={() => onNavigate('hosts')} className="hover:text-[#132A1E]">
              Local Hosts
            </button>
            <button type="button" onClick={() => onNavigate('experiences')} className="hover:text-[#132A1E]">
              Experiences
            </button>
            <button type="button" onClick={() => onNavigate('become-host')} className="hover:text-[#132A1E]">
              Become a Host
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#132A1E]">
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
