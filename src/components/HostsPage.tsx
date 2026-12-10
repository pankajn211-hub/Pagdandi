import { useMemo, useState } from 'react';
import { Heart, MapPin, MessageSquare, Search, Star, SlidersHorizontal } from 'lucide-react';
import { VisualMedia } from '@/src/components/VisualMedia';
import { EXPERIENCE_CATEGORIES } from '@/src/types/travel';
import type { Favorite, HostProfile } from '@/src/types/travel';

interface HostsPageProps {
  hosts: HostProfile[];
  favorites: Favorite[];
  initialDestination?: string;
  onViewHost: (host: HostProfile) => void;
  onConnectHost: (host: HostProfile) => void;
  onToggleFavorite: (itemType: 'host', item: HostProfile) => void;
}

export function HostsPage({
  hosts,
  favorites,
  initialDestination = '',
  onViewHost,
  onConnectHost,
  onToggleFavorite,
}: HostsPageProps) {
  const [searchText, setSearchText] = useState(initialDestination);
  const [selectedState, setSelectedState] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [maxBudget, setMaxBudget] = useState<number>(0);
  const [minRating, setMinRating] = useState<number>(0);
  const [availabilityFilter, setAvailabilityFilter] = useState('');

  const states = useMemo(() => {
    const s = new Set(hosts.map((h) => h.state));
    return ['All', ...Array.from(s).sort()];
  }, [hosts]);

  const languages = useMemo(() => {
    const l = new Set(hosts.flatMap((h) => h.languages));
    return ['All', ...Array.from(l).sort()];
  }, [hosts]);

  const filteredHosts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const avail = availabilityFilter.trim().toLowerCase();
    return hosts.filter((h) => {
      if (selectedState !== 'All' && h.state !== selectedState) return false;
      if (
        selectedCategory !== 'All' &&
        !h.expertise.some((e) => e.toLowerCase().includes(selectedCategory.toLowerCase()))
      ) {
        return false;
      }
      if (selectedLanguage !== 'All' && !h.languages.includes(selectedLanguage)) return false;
      if (maxBudget > 0 && h.startingPrice > maxBudget) return false;
      if (minRating > 0 && h.rating < minRating) return false;
      if (avail && !h.availability.toLowerCase().includes(avail)) return false;
      if (q) {
        const hay = `${h.fullName} ${h.location} ${h.state} ${h.shortIntro} ${h.expertise.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hosts, searchText, selectedState, selectedCategory, selectedLanguage, maxBudget, minRating, availabilityFilter]);

  const resetFilters = () => {
    setSearchText('');
    setSelectedState('All');
    setSelectedCategory('All');
    setSelectedLanguage('All');
    setMaxBudget(0);
    setMinRating(0);
    setAvailabilityFilter('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-8">
        <p className="text-sm font-medium text-[#2D6A4F]">Local Host Directory</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#132A1E] mt-1 tracking-tight">
          Connect with people who know the land
        </h1>
        <p className="text-sm text-[#4A5D52] mt-2 leading-relaxed">
          Filter hosts by destination, state, expertise, language, budget, rating, or availability. Sample demo profiles are clearly marked.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#E2E6DE] bg-white p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A5D52] absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search destination, host name, or trail focus..."
              aria-label="Search hosts by destination or keyword"
              className="w-full rounded-lg border border-[#E2E6DE] bg-[#F9FAF8] pl-10 pr-3 py-2 text-sm text-[#132A1E] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="relative md:w-56">
            <SlidersHorizontal className="w-4 h-4 text-[#4A5D52] absolute left-3.5 top-3" />
            <input
              type="text"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              placeholder="Availability (e.g. Daily, Sun)"
              aria-label="Filter by availability"
              className="w-full rounded-lg border border-[#E2E6DE] bg-[#F9FAF8] pl-10 pr-3 py-2 text-sm text-[#132A1E] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            aria-label="Filter by state"
            className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
          >
            {states.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All States' : st}
              </option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by expertise category"
            className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {EXPERIENCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by language"
            className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang === 'All' ? 'All Languages' : lang}
              </option>
            ))}
          </select>

          <select
            value={maxBudget}
            onChange={(e) => setMaxBudget(Number(e.target.value))}
            aria-label="Filter by maximum budget"
            className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
          >
            <option value={0}>Any Budget</option>
            <option value={1500}>Up to ₹1,500</option>
            <option value={2000}>Up to ₹2,000</option>
            <option value={3000}>Up to ₹3,000</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            aria-label="Filter by host rating"
            className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
          >
            <option value={0}>Any Rating</option>
            <option value={4.5}>4.5+ Stars</option>
            <option value={4.8}>4.8+ Stars</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg border border-[#E2E6DE] bg-[#F9FAF8] px-3 py-2 text-xs font-semibold text-[#132A1E] hover:bg-[#F1F3EF] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-5 flex items-center justify-between text-xs text-[#4A5D52]">
        <span className="tabular-nums">
          Showing {filteredHosts.length} {filteredHosts.length === 1 ? 'host' : 'hosts'}
        </span>
      </div>

      {filteredHosts.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">No hosts match these filters</h2>
          <p className="text-sm text-[#4A5D52] mt-2">
            Try clearing a language or budget constraint to see more local guides.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white hover:bg-[#132A1E]"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHosts.map((host) => {
            const isSaved = favorites.some((f) => f.itemType === 'host' && f.itemId === host.id);
            return (
              <article
                key={host.id}
                className="rounded-2xl border border-[#E2E6DE] bg-white p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 border border-[#E2E6DE]">
                        <VisualMedia
                          src={host.photoURL}
                          alt={host.fullName}
                          variant="avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-semibold text-[#132A1E] truncate">
                          {host.fullName}
                        </h2>
                        <p className="flex items-center gap-1 text-xs text-[#4A5D52] mt-0.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                          <span className="truncate">
                            {host.location}, {host.state}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite('host', host)}
                      aria-label={isSaved ? 'Remove host from favourites' : 'Save host to favourites'}
                      className="rounded-lg p-2 text-[#4A5D52] hover:bg-[#F1F3EF] transition-colors shrink-0"
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C86D2D] text-[#C86D2D]' : ''}`} />
                    </button>
                  </div>

                  {/* Unboxed Metadata Line */}
                  <p className="mt-3 text-xs text-[#4A5D52]">
                    {host.isDemo
                      ? 'Demo Host Profile'
                      : host.verificationStatus === 'verified'
                      ? 'Verified Local Host'
                      : 'Community Host'}
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{host.yearsExperience} yrs experience</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{host.experienceCount} experiences</span>
                  </p>

                  <p className="mt-3 text-sm text-[#132A1E] leading-relaxed line-clamp-3">{host.shortIntro}</p>

                  <div className="mt-3.5 space-y-1 text-xs text-[#4A5D52]">
                    <p>
                      <span className="font-semibold text-[#132A1E]">Languages:</span> {host.languages.join(' · ')}
                    </p>
                    <p>
                      <span className="font-semibold text-[#132A1E]">Expertise:</span> {host.expertise.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E2E6DE]">
                  <div className="flex items-center justify-between text-xs mb-3.5">
                    <span className="inline-flex items-center gap-1 font-medium text-[#132A1E] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#C86D2D] text-[#C86D2D]" />
                      {host.rating > 0 ? host.rating.toFixed(1) : 'New'}
                      {host.reviewCount > 0 && <span className="text-[#4A5D52]">({host.reviewCount} reviews)</span>}
                    </span>
                    <span className="font-mono font-semibold text-[#132A1E] tabular-nums">
                      From ₹{host.startingPrice.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onViewHost(host)}
                      className="flex-1 rounded-lg border border-[#CBD2C4] bg-white px-3 py-2 text-xs font-semibold text-[#132A1E] hover:bg-[#F9FAF8] transition-colors whitespace-nowrap"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onConnectHost(host)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132A1E] transition-colors whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Connect
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
