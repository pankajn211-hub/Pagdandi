export type AccountType = 'traveller' | 'host';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type ExperienceCategory =
  | 'Hidden Places'
  | 'Food and Cuisine'
  | 'Trekking and Hiking'
  | 'Adventure'
  | 'Culture and Heritage'
  | 'Village Exploration'
  | 'Photography'
  | 'Camping'
  | 'Local Transport and Guidance'
  | 'Custom Experiences';

export const EXPERIENCE_CATEGORIES: ExperienceCategory[] = [
  'Hidden Places',
  'Food and Cuisine',
  'Trekking and Hiking',
  'Adventure',
  'Culture and Heritage',
  'Village Exploration',
  'Photography',
  'Camping',
  'Local Transport and Guidance',
  'Custom Experiences',
];

export type DifficultyLevel = 'All Levels' | 'Easy' | 'Moderate' | 'Challenging';

export type ExperienceStatus = 'draft' | 'published' | 'unpublished';

export type BookingStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed';

export type PageView =
  | 'home'
  | 'explore'
  | 'hosts'
  | 'host-profile'
  | 'experiences'
  | 'become-host'
  | 'about'
  | 'favorites'
  | 'messages'
  | 'traveller-dashboard'
  | 'host-dashboard'
  | 'admin-dashboard';

export interface UserAccount {
  uid: string;
  email: string;
  fullName: string;
  photoURL?: string;
  accountType: AccountType;
  hostUpgradeRequested: boolean;
  suspended: boolean;
  bio?: string;
  homeLocation?: string;
  travelInterests?: string[];
  favouriteDestinations?: string[];
  travelStyle?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicProfile {
  uid: string;
  fullName: string;
  photoURL?: string;
  accountType: AccountType;
  homeLocation?: string;
  bio?: string;
  travelInterests?: string[];
  favouriteDestinations?: string[];
  travelStyle?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HostProfile {
  id: string;
  uid: string;
  fullName: string;
  photoURL?: string;
  location: string;
  state: string;
  hometown?: string;
  shortIntro: string;
  about: string;
  languages: string[];
  yearsExperience: number;
  expertise: string[];
  interests?: string[];
  verificationStatus: VerificationStatus;
  isDemo: boolean;
  rating: number;
  reviewCount: number;
  experienceCount: number;
  startingPrice: number;
  availability: string;
  availableDays?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Experience {
  id: string;
  hostId: string;
  hostUid: string;
  hostName: string;
  hostPhoto?: string;
  title: string;
  description: string;
  destination: string;
  state: string;
  meetingLocation: string;
  category: ExperienceCategory;
  photos: string[];
  duration: string;
  pricePerPerson: number;
  groupSize: number;
  availableDates?: string[];
  difficultyLevel: DifficultyLevel;
  included?: string[];
  notIncluded?: string[];
  safetyInfo?: string;
  status: ExperienceStatus;
  isDemo: boolean;
  rating: number;
  reviewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Booking {
  id: string;
  experienceId: string;
  experienceTitle: string;
  destination: string;
  hostUid: string;
  hostName: string;
  hostPhoto?: string;
  travellerUid: string;
  travellerName: string;
  travellerPhoto?: string;
  preferredDate: string;
  suggestedDate?: string;
  travellersCount: number;
  totalEstimate: number;
  message: string;
  hostNote?: string;
  status: BookingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  travellerUid: string;
  travellerName: string;
  travellerPhoto?: string;
  hostUid: string;
  hostName: string;
  hostPhoto?: string;
  bookingId?: string;
  experienceTitle?: string;
  lastMessage: string;
  lastSenderUid: string;
  unreadBy: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Message {
  id: string;
  conversationId: string;
  senderUid: string;
  senderName: string;
  senderPhoto?: string;
  text: string;
  createdAt?: unknown;
}

export interface Review {
  id: string;
  bookingId: string;
  experienceId: string;
  experienceTitle: string;
  hostUid: string;
  hostName: string;
  travellerUid: string;
  travellerName: string;
  travellerPhoto?: string;
  overallRating: number;
  experienceQuality: number;
  hostBehaviour: number;
  valueForMoney: number;
  feedback: string;
  createdAt?: unknown;
}

export interface Favorite {
  id: string;
  uid: string;
  itemType: 'host' | 'experience' | 'destination';
  itemId: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  location?: string;
  createdAt?: unknown;
}

export interface Report {
  id: string;
  reporterUid: string;
  reporterName: string;
  targetType: 'host' | 'experience' | 'review' | 'user';
  targetId: string;
  targetTitle: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  actorUid: string;
  actorName: string;
  type: 'booking_request' | 'booking_update' | 'message' | 'verification' | 'review';
  title: string;
  body: string;
  linkTab?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface DestinationItem {
  id: string;
  name: string;
  state: string;
  regionLabel: string;
  tagline: string;
  highlights: string[];
  imageUrl: string;
  accentTone: string;
  hostCountLabel: string;
}
