import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from '@/src/components/AuthModal';
import { AboutPage, BecomeHostPage } from '@/src/components/BecomeHostAboutPages';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { ExperienceDetailModal } from '@/src/components/ExperienceDetailModal';
import { ExperiencesPage } from '@/src/components/ExperiencesPage';
import { FavoritesPage } from '@/src/components/FavoritesPage';
import { HomePage } from '@/src/components/HomePage';
import { HostDashboard } from '@/src/components/HostDashboard';
import { HostProfileView } from '@/src/components/HostProfileView';
import { HostsPage } from '@/src/components/HostsPage';
import { MessagesPage } from '@/src/components/MessagesPage';
import { Navbar } from '@/src/components/Navbar';
import { TravellerDashboard } from '@/src/components/TravellerDashboard';
import { AdminDashboard } from '@/src/components/AdminDashboard';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { ToastProvider, useToast } from '@/src/contexts/ToastContext';
import { DEMO_EXPERIENCES, DEMO_HOSTS, DEMO_REVIEWS } from '@/src/data/demoCatalog';
import {
  createBookingRequest,
  fetchAllReviews,
  fetchHostBookings,
  fetchHostsCatalog,
  fetchPublishedExperiences,
  fetchTravellerBookings,
  fetchUserFavorites,
  getOrCreateConversation,
  submitReport,
  subscribeUserConversations,
  subscribeUserNotifications,
  toggleFavoriteItem,
} from '@/src/services/travelService';
import type {
  AccountType,
  Booking,
  Conversation,
  DestinationItem,
  Experience,
  Favorite,
  HostProfile,
  NotificationItem,
  PageView,
  Review,
} from '@/src/types/travel';

function PagdandiAppShell() {
  const { authReady, firebaseUser, userAccount, emailVerified } = useAuth();
  const { showToast } = useToast();

  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authDefaultRole, setAuthDefaultRole] = useState<AccountType>('traveller');

  // Public catalog state
  const [hosts, setHosts] = useState<HostProfile[]>(DEMO_HOSTS);
  const [experiences, setExperiences] = useState<Experience[]>(DEMO_EXPERIENCES);
  const [reviews, setReviews] = useState<Review[]>(DEMO_REVIEWS);

  // Navigation & filter handoffs
  const [searchQueryFilter, setSearchQueryFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [selectedHost, setSelectedHost] = useState<HostProfile | null>(null);
  const [selectedExperience, setSelectedExperience] = useState<Experience | null>(null);

  // Authenticated user state
  const [travellerBookings, setTravellerBookings] = useState<Booking[]>([]);
  const [hostBookings, setHostBookings] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [h, e, r] = await Promise.all([
        fetchHostsCatalog(),
        fetchPublishedExperiences(),
        fetchAllReviews(),
      ]);
      setHosts(h);
      setExperiences(e);
      setReviews(r);
    } catch (err) {
      console.error('Catalog refresh fallback to bundled demo:', err);
    }
  }, []);

  const loadUserWorkspaceData = useCallback(async () => {
    if (!authReady || !firebaseUser || !emailVerified) {
      setTravellerBookings([]);
      setHostBookings([]);
      setFavorites([]);
      return;
    }
    try {
      const [tb, favs] = await Promise.all([
        fetchTravellerBookings(firebaseUser.uid),
        fetchUserFavorites(firebaseUser.uid),
      ]);
      setTravellerBookings(tb);
      setFavorites(favs);

      if (userAccount?.accountType === 'host') {
        const hb = await fetchHostBookings(firebaseUser.uid);
        setHostBookings(hb);
      } else {
        setHostBookings([]);
      }
    } catch (err) {
      console.error('Failed loading workspace data:', err);
    }
  }, [authReady, firebaseUser, emailVerified, userAccount?.accountType]);

  useEffect(() => {
    void loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    void loadUserWorkspaceData();
  }, [loadUserWorkspaceData]);

  // Real-time conversations & notifications listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || !emailVerified) {
      setConversations([]);
      setNotifications([]);
      return;
    }
    const unsubConv = subscribeUserConversations(firebaseUser.uid, setConversations);
    const unsubNotif = subscribeUserNotifications(firebaseUser.uid, setNotifications);
    return () => {
      unsubConv();
      unsubNotif();
    };
  }, [authReady, firebaseUser, emailVerified]);

  const openAuth = (mode: 'login' | 'signup' = 'login', role: AccountType = 'traveller') => {
    setAuthMode(mode);
    setAuthDefaultRole(role);
    setAuthModalOpen(true);
  };

  const navigate = (page: PageView) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = async (
    itemType: 'host' | 'experience' | 'destination',
    item: HostProfile | Experience | DestinationItem
  ) => {
    if (!firebaseUser || !emailVerified) {
      openAuth('login');
      showToast({ type: 'info', title: 'Sign in required', message: 'Log in to save favourites.' });
      return;
    }
    const currentlySaved = favorites.some((f) => f.itemType === itemType && f.itemId === item.id);
    const title = 'fullName' in item ? item.fullName : 'title' in item ? item.title : item.name;
    const imageUrl =
      'photos' in item ? item.photos[0] : 'imageUrl' in item ? item.imageUrl : item.photoURL;
    const location =
      'location' in item
        ? `${item.location}, ${item.state}`
        : 'destination' in item
        ? `${item.destination}, ${item.state}`
        : item.regionLabel;
    const subtitle =
      'shortIntro' in item ? item.shortIntro : 'category' in item ? item.category : item.tagline;

    const saved = await toggleFavoriteItem({
      uid: firebaseUser.uid,
      itemType,
      itemId: item.id,
      title,
      subtitle,
      imageUrl,
      location,
      currentlySaved,
    });
    await loadUserWorkspaceData();
    showToast({ type: 'success', title: saved ? 'Saved to favourites' : 'Removed from favourites' });
  };

  const handleConnectHost = async (host: HostProfile, experienceTitle?: string) => {
    if (!firebaseUser || !emailVerified || !userAccount) {
      openAuth('login');
      showToast({ type: 'info', title: 'Sign in to message', message: 'Create or sign into an account to chat with hosts.' });
      return;
    }
    if (host.uid === firebaseUser.uid) {
      showToast({ type: 'info', title: 'That is your own host profile' });
      return;
    }
    const conv = await getOrCreateConversation({
      traveller: {
        uid: firebaseUser.uid,
        fullName: userAccount.fullName,
        photoURL: userAccount.photoURL,
      },
      host: {
        uid: host.uid,
        fullName: host.fullName,
        photoURL: host.photoURL,
      },
      experienceTitle,
    });
    setSelectedConversationId(conv.id);
    navigate('messages');
  };

  const handleSubmitBooking = async (params: {
    experience: Experience;
    preferredDate: string;
    travellersCount: number;
    message: string;
  }) => {
    if (!firebaseUser || !emailVerified || !userAccount) {
      openAuth('login');
      throw new Error('Please sign in to send a booking request.');
    }
    if (userAccount.suspended) {
      throw new Error('Your account is currently suspended.');
    }
    if (params.experience.hostUid === firebaseUser.uid) {
      throw new Error('You cannot book your own experience.');
    }

    const booking = await createBookingRequest({
      experience: params.experience,
      traveller: {
        uid: firebaseUser.uid,
        fullName: userAccount.fullName,
        photoURL: userAccount.photoURL,
      },
      preferredDate: params.preferredDate,
      travellersCount: params.travellersCount,
      message: params.message,
    });

    await getOrCreateConversation({
      traveller: {
        uid: firebaseUser.uid,
        fullName: userAccount.fullName,
        photoURL: userAccount.photoURL,
      },
      host: {
        uid: params.experience.hostUid,
        fullName: params.experience.hostName,
        photoURL: params.experience.hostPhoto,
      },
      bookingId: booking.id,
      experienceTitle: params.experience.title,
      initialMessage: `Booking Request (${params.preferredDate}, ${params.travellersCount} guests): ${params.message}`,
    });

    await loadUserWorkspaceData();
    showToast({
      type: 'success',
      title: 'Booking request sent',
      message: 'View status in your Traveller Dashboard or continue chatting in Messages.',
    });
  };

  const unreadMessagesCount = firebaseUser
    ? conversations.filter((c) => c.unreadBy.includes(firebaseUser.uid)).length
    : 0;
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const selectedExpHost = selectedExperience
    ? hosts.find((h) => h.uid === selectedExperience.hostUid || h.id === selectedExperience.hostId) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAF8] text-[#132A1E]">
      <Navbar
        currentPage={currentPage}
        onNavigate={(p) => {
          if (p === 'explore' || p === 'experiences') {
            setSearchQueryFilter('');
            setStateFilter('All');
          }
          navigate(p);
        }}
        onOpenAuth={(mode) => openAuth(mode)}
        unreadMessagesCount={unreadMessagesCount}
        unreadNotificationsCount={unreadNotificationsCount}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            experiences={experiences}
            onSearchDestination={(q) => {
              setSearchQueryFilter(q);
              setStateFilter('All');
              navigate('experiences');
            }}
            onSelectDestination={(dest) => {
              setSearchQueryFilter('');
              setStateFilter(dest.state);
              navigate('experiences');
            }}
            onSelectExperience={(exp) => setSelectedExperience(exp)}
            onNavigate={navigate}
          />
        )}

        {(currentPage === 'explore' || currentPage === 'experiences') && (
          <ExperiencesPage
            mode={currentPage}
            experiences={experiences}
            favorites={favorites}
            initialQuery={searchQueryFilter}
            initialStateFilter={stateFilter}
            onSelectExperience={(exp) => setSelectedExperience(exp)}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {currentPage === 'hosts' && (
          <HostsPage
            hosts={hosts}
            favorites={favorites}
            onViewHost={(host) => {
              setSelectedHost(host);
              navigate('host-profile');
            }}
            onConnectHost={(host) => void handleConnectHost(host)}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {currentPage === 'host-profile' && selectedHost && (
          <HostProfileView
            host={selectedHost}
            hostExperiences={experiences.filter(
              (e) => e.status === 'published' && (e.hostUid === selectedHost.uid || e.hostId === selectedHost.id)
            )}
            reviews={reviews}
            isSaved={favorites.some((f) => f.itemType === 'host' && f.itemId === selectedHost.id)}
            onBack={() => navigate('hosts')}
            onConnect={(h) => void handleConnectHost(h)}
            onSelectExperience={(exp) => setSelectedExperience(exp)}
            onToggleFavorite={(h) => void handleToggleFavorite('host', h)}
            onSubmitReport={async (reason, details) => {
              if (!firebaseUser || !emailVerified || !userAccount) {
                openAuth('login');
                return;
              }
              await submitReport({
                reporter: { uid: firebaseUser.uid, fullName: userAccount.fullName },
                targetType: 'host',
                targetId: selectedHost.id,
                targetTitle: selectedHost.fullName,
                reason,
                details,
              });
              showToast({ type: 'success', title: 'Report submitted', message: 'Our moderation team will review it.' });
            }}
          />
        )}

        {currentPage === 'become-host' && (
          <BecomeHostPage
            onOpenAuth={() => openAuth('signup', 'host')}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={navigate} />}

        {currentPage === 'messages' && (
          <MessagesPage
            conversations={conversations}
            selectedConversationId={selectedConversationId}
            onSelectConversation={setSelectedConversationId}
            onOpenAuth={() => openAuth('login')}
          />
        )}

        {currentPage === 'favorites' && (
          <FavoritesPage
            favorites={favorites}
            isSignedIn={Boolean(firebaseUser && emailVerified)}
            onOpenAuth={() => openAuth('login')}
            onRemoveFavorite={async (fav) => {
              if (!firebaseUser) return;
              await toggleFavoriteItem({
                uid: firebaseUser.uid,
                itemType: fav.itemType,
                itemId: fav.itemId,
                title: fav.title,
                currentlySaved: true,
              });
              await loadUserWorkspaceData();
            }}
            onOpenItem={(fav) => {
              if (fav.itemType === 'host') {
                const match = hosts.find((h) => h.id === fav.itemId);
                if (match) {
                  setSelectedHost(match);
                  navigate('host-profile');
                }
              } else if (fav.itemType === 'experience') {
                const match = experiences.find((e) => e.id === fav.itemId);
                if (match) setSelectedExperience(match);
              } else {
                setStateFilter(fav.title);
                navigate('experiences');
              }
            }}
          />
        )}

        {currentPage === 'traveller-dashboard' && (
          <TravellerDashboard
            bookings={travellerBookings}
            reviews={reviews}
            favorites={favorites}
            notifications={notifications}
            onRefreshData={async () => {
              await loadUserWorkspaceData();
              await loadPublicCatalog();
            }}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'host-dashboard' && (
          <HostDashboard
            hostBookings={hostBookings}
            reviews={reviews}
            onRefreshData={async () => {
              await loadUserWorkspaceData();
              await loadPublicCatalog();
            }}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'admin-dashboard' && (
          <AdminDashboard onRefreshCatalog={loadPublicCatalog} />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        defaultRole={authDefaultRole}
        onClose={() => setAuthModalOpen(false)}
      />

      <ExperienceDetailModal
        experience={selectedExperience}
        host={selectedExpHost}
        reviews={reviews}
        isSaved={
          selectedExperience
            ? favorites.some((f) => f.itemType === 'experience' && f.itemId === selectedExperience.id)
            : false
        }
        onClose={() => setSelectedExperience(null)}
        onViewHost={(h) => {
          setSelectedHost(h);
          navigate('host-profile');
        }}
        onMessageHost={(h, expTitle) => void handleConnectHost(h, expTitle)}
        onToggleFavorite={(exp) => void handleToggleFavorite('experience', exp)}
        onSubmitBooking={handleSubmitBooking}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <PagdandiAppShell />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
