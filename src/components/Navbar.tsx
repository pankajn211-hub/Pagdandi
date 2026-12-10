import { useState, useRef, useEffect } from 'react';
import { Menu, X, ChevronDown, Heart, MessageSquare, LayoutDashboard, Shield, LogOut, Compass } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import type { PageView } from '@/src/types/travel';

interface NavbarProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  unreadMessagesCount: number;
  unreadNotificationsCount: number;
}

export function Navbar({
  currentPage,
  onNavigate,
  onOpenAuth,
  unreadMessagesCount,
  unreadNotificationsCount,
}: NavbarProps) {
  const { firebaseUser, userAccount, isAdmin, emailVerified, signOutUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navLinks: { label: string; page: PageView }[] = [
    { label: 'Explore', page: 'explore' },
    { label: 'Local Hosts', page: 'hosts' },
    { label: 'Experiences', page: 'experiences' },
    { label: 'Become a Host', page: 'become-host' },
    { label: 'About', page: 'about' },
  ];

  const handleLinkClick = (page: PageView) => {
    onNavigate(page);
    setMobileOpen(false);
    setMenuOpen(false);
  };

  const totalUnread = unreadMessagesCount + unreadNotificationsCount;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6DE] bg-[#F9FAF8]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-2xl font-semibold tracking-tight text-[#132A1E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] rounded-md"
        >
          Pagdandi
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {navLinks.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleLinkClick(item.page)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                  active
                    ? 'text-[#132A1E] border-[#1B4332]'
                    : 'text-[#4A5D52] border-transparent hover:text-[#132A1E] hover:border-[#CBD2C4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {firebaseUser && emailVerified ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6DE] bg-white px-3.5 py-2 text-sm font-medium text-[#132A1E] hover:border-[#CBD2C4] transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[140px] truncate">
                  {userAccount?.fullName || firebaseUser.displayName || 'Account'}
                </span>
                {totalUnread > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#C86D2D] font-semibold">
                    ({totalUnread})
                  </span>
                )}
                <ChevronDown className="w-4 h-4 text-[#4A5D52]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E2E6DE] bg-white p-1.5 shadow-lg">
                  <div className="px-3 py-2 border-b border-[#E2E6DE] mb-1">
                    <p className="text-xs text-[#4A5D52] truncate">{firebaseUser.email}</p>
                    <p className="text-xs font-medium text-[#132A1E] mt-0.5">
                      {userAccount?.accountType === 'host' ? 'Local Host Account' : 'Traveller Account'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('traveller-dashboard')}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#132A1E] hover:bg-[#F1F3EF] transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#2D6A4F]" />
                    Traveller Dashboard
                  </button>
                  {userAccount?.accountType === 'host' && (
                    <button
                      type="button"
                      onClick={() => handleLinkClick('host-dashboard')}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#132A1E] hover:bg-[#F1F3EF] transition-colors"
                    >
                      <Compass className="w-4 h-4 text-[#2D6A4F]" />
                      Host Workspace
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleLinkClick('messages')}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-[#132A1E] hover:bg-[#F1F3EF] transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <MessageSquare className="w-4 h-4 text-[#2D6A4F]" />
                      Messages
                    </span>
                    {unreadMessagesCount > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[#C86D2D] font-semibold">
                        {unreadMessagesCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('favorites')}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#132A1E] hover:bg-[#F1F3EF] transition-colors"
                  >
                    <Heart className="w-4 h-4 text-[#2D6A4F]" />
                    Saved Favourites
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleLinkClick('admin-dashboard')}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#132A1E] hover:bg-[#F1F3EF] transition-colors"
                    >
                      <Shield className="w-4 h-4 text-[#C86D2D]" />
                      Admin Console
                    </button>
                  )}
                  <div className="my-1 border-t border-[#E2E6DE]" />
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await signOutUser();
                      onNavigate('home');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#B42318] hover:bg-[#FEF3F2] transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white hover:bg-[#132A1E] transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser && !emailVerified ? 'Verify Account' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-[#E2E6DE] bg-white p-2 text-[#132A1E] min-h-[40px] min-w-[40px]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E6DE] bg-white px-4 py-4 space-y-1">
          {navLinks.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleLinkClick(item.page)}
              className={`block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium ${
                currentPage === item.page ? 'bg-[#F1F3EF] text-[#132A1E]' : 'text-[#4A5D52] hover:bg-[#F9FAF8]'
              }`}
            >
              {item.label}
            </button>
          ))}
          {!firebaseUser && (
            <div className="pt-2 border-t border-[#E2E6DE] flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('login');
                }}
                className="flex-1 rounded-lg border border-[#E2E6DE] px-3 py-2.5 text-sm font-medium text-[#132A1E]"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('signup');
                }}
                className="flex-1 rounded-lg bg-[#1B4332] px-3 py-2.5 text-sm font-medium text-white"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
