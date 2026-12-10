import { useMemo, useState } from 'react';
import { Heart, MapPin, Search, Star } from 'lucide-react';
import { DEMO_DESTINATIONS } from '@/src/data/demoCatalog';
import { searchExperiencesCatalog } from '@/src/services/travelService';
import { VisualMedia } from '@/src/components/VisualMedia';
import { EXPERIENCE_CATEGORIES, type DestinationItem, type Experience, type ExperienceCategory, type Favorite } from '@/src/types/travel';

interface ExperiencesPageProps {
  mode: 'explore' | 'experiences';
  experiences: Experience[];
  favorites: Favorite[];
  initialQuery?: string;
  initialStateFilter?: string;
  onSelectExperience: (exp: Experience) => void;
  onToggleFavorite: (itemType: 'experience' | 'destination', item: Experience | DestinationItem) => void;
}

export function ExperiencesPage({
  mode,
  experiences,
  favorites,
  initialQuery = '',
  initialStateFilter = 'All',
  onSelectExperience,
  onToggleFavorite,
}: ExperiencesPageProps) {
  const [queryText, setQueryText] = useState(initialQuery);
  const [selectedState, setSelectedState] = useState(initialStateFilter);
  const [selectedCategory, setSelectedCategory] = useState<ExperienceCategory | 'All'>('All');
  const [sortBy, setSortBy] = useState<'rating' | 'price_asc' | 'price_desc'>('rating');
  const [maxPrice, setMaxPrice] = useState<number>(0);

  const states = useMemo(() => {
    const set = new Set(experiences.map((e) => e.state));
    return ['All', ...Array.from(set).sort()];
  }, [experiences]);

  const results = useMemo(() => {
    return searchExperiencesCatalog(experiences, {
      queryText,
      state: selectedState,
      category: selectedCategory,
      maxPrice,
      sortBy,
    });
  }, [experiences, queryText, selectedState, selectedCategory, maxPrice, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-8">
        <p className="text-sm font-medium text-[#2D6A4F]">
          {mode === 'explore' ? 'Explore India & Beyond' : 'Local Experiences'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#132A1E] mt-1 tracking-tight">
          {mode === 'explore'
            ? 'Unexplored valleys, kitchens, and community trails'
            : 'Handcrafted experiences led by locals'}
        </h1>
      </div>

      {/* In Explore Mode, show regional destination strip */}
      {mode === 'explore' && (
        <section className="mb-12">
          <h2 className="font-display text-xl font-semibold text-[#132A1E] mb-4">Featured Destinations</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {DEMO_DESTINATIONS.map((dest) => {
              const saved = favorites.some((f) => f.itemType === 'destination' && f.itemId === dest.id);
              return (
                <div
                  key={dest.id}
                  className="rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full relative bg-[#F1F3EF]">
                    <VisualMedia
                      src={dest.imageUrl}
                      alt={dest.name}
                      fallbackLabel={dest.regionLabel}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleFavorite('destination', dest)}
                      aria-label={saved ? 'Remove destination from favourites' : 'Save destination to favourites'}
                      className="absolute top-3 right-3 rounded-lg bg-white/90 p-2 text-[#132A1E] hover:bg-white shadow-xs"
                    >
                      <Heart className={`w-4 h-4 ${saved ? 'fill-[#C86D2D] text-[#C86D2D]' : ''}`} />
                    </button>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#4A5D52]">{dest.regionLabel}</p>
                      <h3 className="font-display text-lg font-semibold text-[#132A1E] mt-0.5">{dest.name}</h3>
                      <p className="text-xs text-[#4A5D52] mt-1.5 leading-relaxed">{dest.tagline}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedState(dest.state);
                        setQueryText('');
                      }}
                      className="mt-4 text-left text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      Filter experiences in {dest.name} →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Category Controls */}
      <div className="rounded-2xl border border-[#E2E6DE] bg-white p-4 sm:p-5 mb-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-[#4A5D52] absolute left-3.5 top-3" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search destinations, food, treks, hidden waterfalls..."
              aria-label="Search experiences"
              className="w-full rounded-lg border border-[#E2E6DE] bg-[#F9FAF8] pl-10 pr-3 py-2 text-sm text-[#132A1E] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            aria-label="Filter by state"
            className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E]"
          >
            {states.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All States' : st}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Filter by max price"
              className="flex-1 rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E]"
            >
              <option value={0}>Any Price</option>
              <option value={1500}>≤ ₹1,500</option>
              <option value={2000}>≤ ₹2,000</option>
              <option value={3000}>≤ ₹3,000</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'rating' | 'price_asc' | 'price_desc')}
              aria-label="Sort experiences"
              className="flex-1 rounded-lg border border-[#E2E6DE] bg-white px-3 py-2 text-xs font-medium text-[#132A1E]"
            >
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low–High</option>
              <option value="price_desc">Price: High–Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-[#1B4332] text-white'
                : 'bg-[#F1F3EF] text-[#4A5D52] hover:text-[#132A1E]'
            }`}
          >
            All Categories
          </button>
          {EXPERIENCE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#1B4332] text-white'
                  : 'bg-[#F1F3EF] text-[#4A5D52] hover:text-[#132A1E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[#4A5D52] mb-5 tabular-nums">
        {results.length} {results.length === 1 ? 'experience' : 'experiences'} found
      </p>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">No experiences match your search</h2>
          <p className="text-sm text-[#4A5D52] mt-2">
            Try switching to “All States” or another experience category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              setSelectedState('All');
              setSelectedCategory('All');
              setMaxPrice(0);
            }}
            className="mt-5 rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white"
          >
            Reset Discovery Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((exp) => {
            const isSaved = favorites.some((f) => f.itemType === 'experience' && f.itemId === exp.id);
            return (
              <article
                key={exp.id}
                className="rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[4/3] w-full relative bg-[#F1F3EF]">
                    <button
                      type="button"
                      onClick={() => onSelectExperience(exp)}
                      className="w-full h-full block text-left"
                    >
                      <VisualMedia
                        src={exp.photos[0]}
                        alt={exp.title}
                        fallbackLabel={`${exp.destination}, ${exp.state}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite('experience', exp)}
                      aria-label={isSaved ? 'Remove experience from favourites' : 'Save experience to favourites'}
                      className="absolute top-3 right-3 rounded-lg bg-white/90 p-2 text-[#132A1E] hover:bg-white shadow-xs"
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C86D2D] text-[#C86D2D]' : ''}`} />
                    </button>
                  </div>

                  <div className="p-5">
                    <p className="text-xs text-[#4A5D52]">
                      {exp.category} · {exp.duration} · {exp.difficultyLevel}
                      {exp.isDemo ? ' · Demo Listing' : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectExperience(exp)}
                      className="text-left block mt-1.5"
                    >
                      <h2 className="font-display text-lg font-semibold text-[#132A1E] leading-snug hover:text-[#1B4332]">
                        {exp.title}
                      </h2>
                    </button>
                    <p className="flex items-center gap-1 text-xs text-[#4A5D52] mt-2">
                      <MapPin className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                      <span>
                        {exp.destination}, {exp.state} · Hosted by {exp.hostName}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#E2E6DE] flex items-center justify-between">
                  <div>
                    <span className="font-mono text-sm font-semibold text-[#132A1E] tabular-nums">
                      ₹{exp.pricePerPerson.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-[#4A5D52]"> / person</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#132A1E] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#C86D2D] text-[#C86D2D]" />
                      {exp.rating > 0 ? exp.rating.toFixed(1) : 'New'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectExperience(exp)}
                      className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132A1E]"
                    >
                      View & Request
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
