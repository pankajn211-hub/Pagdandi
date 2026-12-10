import { Heart, MapPin, Trash2 } from 'lucide-react';
import { VisualMedia } from '@/src/components/VisualMedia';
import type { Favorite } from '@/src/types/travel';

interface FavoritesPageProps {
  favorites: Favorite[];
  isSignedIn: boolean;
  onOpenAuth: () => void;
  onRemoveFavorite: (fav: Favorite) => void;
  onOpenItem: (fav: Favorite) => void;
}

export function FavoritesPage({
  favorites,
  isSignedIn,
  onOpenAuth,
  onRemoveFavorite,
  onOpenItem,
}: FavoritesPageProps) {
  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Heart className="w-8 h-8 text-[#C86D2D] mx-auto mb-3" />
        <h1 className="font-display text-2xl font-semibold text-[#132A1E]">Saved Favourites</h1>
        <p className="text-sm text-[#4A5D52] mt-2">
          Sign in to save local hosts, experiences, and destinations to your personal travel list.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-medium text-[#2D6A4F]">Your Shortlist</p>
        <h1 className="font-display text-3xl font-semibold text-[#132A1E] mt-1">
          Saved Favourites ({favorites.length})
        </h1>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#132A1E]">Nothing saved yet</h2>
          <p className="text-sm text-[#4A5D52] mt-2">
            Tap the heart icon on any host, experience, or destination to keep it here for your next trip.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((fav) => (
            <article key={fav.id} className="rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F1F3EF]">
                <VisualMedia
                  src={fav.imageUrl}
                  alt={fav.title}
                  variant={fav.itemType === 'host' ? 'avatar' : 'landscape'}
                  fallbackLabel={fav.location || fav.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#2D6A4F] capitalize">{fav.itemType}</p>
                  <h2 className="font-display text-lg font-semibold text-[#132A1E] mt-1">{fav.title}</h2>
                  {fav.location && (
                    <p className="flex items-center gap-1 text-xs text-[#4A5D52] mt-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" />
                      {fav.location}
                    </p>
                  )}
                  {fav.subtitle && <p className="text-xs text-[#4A5D52] mt-2 line-clamp-2">{fav.subtitle}</p>}
                </div>
                <div className="mt-4 pt-3.5 border-t border-[#E2E6DE] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenItem(fav)}
                    className="rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132A1E]"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFavorite(fav)}
                    aria-label="Remove from favourites"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6DE] px-3 py-2 text-xs text-[#B42318] hover:bg-[#FEF3F2]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
