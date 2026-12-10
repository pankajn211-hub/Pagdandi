import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { DEMO_EXPERIENCES, DEMO_HOSTS, DEMO_REVIEWS } from '@/src/data/demoCatalog';
import { auth, db, handleFirestoreError, OperationType, storage } from '@/src/lib/firebase';
import {
  BLUEPRINT_LIMITS,
  clampString,
  isValidId,
  sanitizeId,
  sanitizeImageUrl,
  sanitizeStringArray,
} from '@/src/lib/validation';
import type {
  AccountType,
  Booking,
  BookingStatus,
  Conversation,
  Experience,
  ExperienceCategory,
  ExperienceStatus,
  Favorite,
  HostProfile,
  Message,
  NotificationItem,
  PublicProfile,
  Report,
  Review,
  UserAccount,
  VerificationStatus,
} from '@/src/types/travel';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}

/**
 * Search & Discovery Adapter
 * Designed with an explicit service interface so Algolia / Typesense / Meilisearch
 * can replace client-side filtering without changing UI consumers.
 */
export interface SearchCatalogFilters {
  queryText?: string;
  destination?: string;
  state?: string;
  category?: ExperienceCategory | 'All';
  maxPrice?: number;
  sortBy?: 'rating' | 'price_asc' | 'price_desc';
}

export function searchExperiencesCatalog(
  items: Experience[],
  filters: SearchCatalogFilters
): Experience[] {
  const q = (filters.queryText || '').trim().toLowerCase();
  const filtered = items.filter((exp) => {
    if (exp.status !== 'published') return false;
    if (filters.category && filters.category !== 'All' && exp.category !== filters.category) return false;
    if (filters.state && filters.state !== 'All' && exp.state.toLowerCase() !== filters.state.toLowerCase()) {
      return false;
    }
    if (
      filters.destination &&
      filters.destination !== 'All' &&
      !exp.destination.toLowerCase().includes(filters.destination.toLowerCase())
    ) {
      return false;
    }
    if (typeof filters.maxPrice === 'number' && filters.maxPrice > 0 && exp.pricePerPerson > filters.maxPrice) {
      return false;
    }
    if (q) {
      const hay = `${exp.title} ${exp.description} ${exp.destination} ${exp.state} ${exp.category} ${exp.hostName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (filters.sortBy === 'price_asc') {
    sorted.sort((a, b) => a.pricePerPerson - b.pricePerPerson);
  } else if (filters.sortBy === 'price_desc') {
    sorted.sort((a, b) => b.pricePerPerson - a.pricePerPerson);
  } else {
    sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  }
  return sorted;
}

// --- Image Upload (Firebase Storage) ---
export async function uploadImageFile(
  file: File,
  folder: 'profiles' | 'experiences',
  ownerUid: string,
  itemId?: string
): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or AVIF images are supported.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path =
    folder === 'profiles'
      ? `profiles/${ownerUid}/${safeName}`
      : `experiences/${ownerUid}/${itemId || 'listing'}/${safeName}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

// --- Users & Profiles ---
export async function fetchUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserAccountAndProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  photoURL?: string;
  accountType: AccountType;
}): Promise<UserAccount> {
  const safeName = clampString(params.fullName || 'Traveller', BLUEPRINT_LIMITS.fullNameMax);
  const safeEmail = clampString(params.email, BLUEPRINT_LIMITS.emailMax);
  const safePhoto = sanitizeImageUrl(params.photoURL);
  const accountPayload: Record<string, unknown> = {
    uid: params.uid,
    email: safeEmail,
    fullName: safeName.length >= 2 ? safeName : 'Traveller',
    accountType: params.accountType,
    hostUpgradeRequested: false,
    suspended: false,
    bio: '',
    homeLocation: '',
    travelInterests: [],
    favouriteDestinations: [],
    travelStyle: 'Slow & Local',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safePhoto) accountPayload.photoURL = safePhoto;

  const publicPayload: Record<string, unknown> = {
    uid: params.uid,
    fullName: accountPayload.fullName,
    accountType: params.accountType,
    homeLocation: '',
    bio: '',
    travelInterests: [],
    favouriteDestinations: [],
    travelStyle: 'Slow & Local',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safePhoto) publicPayload.photoURL = safePhoto;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', params.uid), accountPayload);
    batch.set(doc(db, 'publicProfiles', params.uid), publicPayload);
    await batch.commit();
    return accountPayload as unknown as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateTravellerProfile(
  uid: string,
  updates: {
    fullName: string;
    bio: string;
    homeLocation: string;
    travelStyle: string;
    travelInterests: string[];
    favouriteDestinations: string[];
    photoURL?: string;
  }
): Promise<void> {
  const fullName = clampString(updates.fullName, BLUEPRINT_LIMITS.fullNameMax);
  const bio = clampString(updates.bio, BLUEPRINT_LIMITS.bioMax);
  const homeLocation = clampString(updates.homeLocation, BLUEPRINT_LIMITS.locationMax);
  const travelStyle = clampString(updates.travelStyle, 80);
  const travelInterests = sanitizeStringArray(updates.travelInterests, 12, 50);
  const favouriteDestinations = sanitizeStringArray(updates.favouriteDestinations, 12, 60);
  const photoURL = sanitizeImageUrl(updates.photoURL);

  const userPatch: Record<string, unknown> = {
    fullName,
    bio,
    homeLocation,
    travelStyle,
    travelInterests,
    favouriteDestinations,
    updatedAt: serverTimestamp(),
  };
  const publicPatch: Record<string, unknown> = {
    fullName,
    bio,
    homeLocation,
    travelStyle,
    travelInterests,
    favouriteDestinations,
    updatedAt: serverTimestamp(),
  };
  if (photoURL) {
    userPatch.photoURL = photoURL;
    publicPatch.photoURL = photoURL;
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), userPatch);
    batch.update(doc(db, 'publicProfiles', uid), publicPatch);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function activateOrRequestHostRole(uid: string, currentAccount: UserAccount): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      accountType: 'host',
      hostUpgradeRequested: true,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'publicProfiles', uid), {
      accountType: 'host',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
  void currentAccount;
}

export async function fetchPublicProfile(uid: string): Promise<PublicProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', uid));
    return snap.exists() ? (snap.data() as PublicProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${uid}`);
  }
}

// --- Hosts ---
export async function fetchHostsCatalog(): Promise<HostProfile[]> {
  try {
    const q = query(collection(db, 'hosts'), limit(50));
    const snap = await getDocs(q);
    const liveHosts = snap.docs.map((d) => d.data() as HostProfile);
    const mergedMap = new Map<string, HostProfile>();
    for (const demo of DEMO_HOSTS) {
      mergedMap.set(demo.id, demo);
    }
    for (const live of liveHosts) {
      mergedMap.set(live.id, live);
    }
    return Array.from(mergedMap.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'hosts');
  }
}

export async function fetchHostById(hostId: string): Promise<HostProfile | null> {
  const demoMatch = DEMO_HOSTS.find((h) => h.id === hostId);
  try {
    const snap = await getDoc(doc(db, 'hosts', hostId));
    if (snap.exists()) return snap.data() as HostProfile;
    return demoMatch || null;
  } catch (error) {
    if (demoMatch) return demoMatch;
    handleFirestoreError(error, OperationType.GET, `hosts/${hostId}`);
  }
}

export async function saveHostProfile(
  uid: string,
  data: {
    fullName: string;
    photoURL?: string;
    location: string;
    state: string;
    hometown: string;
    shortIntro: string;
    about: string;
    languages: string[];
    yearsExperience: number;
    expertise: string[];
    interests: string[];
    startingPrice: number;
    availability: string;
    availableDays: string[];
    requestVerification?: boolean;
  }
): Promise<HostProfile> {
  const path = `hosts/${uid}`;
  try {
    const existingSnap = await getDoc(doc(db, 'hosts', uid));
    const safePhoto = sanitizeImageUrl(data.photoURL);
    const payload: Record<string, unknown> = {
      id: uid,
      uid,
      fullName: clampString(data.fullName, BLUEPRINT_LIMITS.fullNameMax),
      location: clampString(data.location, BLUEPRINT_LIMITS.locationMax),
      state: clampString(data.state, BLUEPRINT_LIMITS.stateMax),
      hometown: clampString(data.hometown, BLUEPRINT_LIMITS.locationMax),
      shortIntro: clampString(data.shortIntro, BLUEPRINT_LIMITS.shortIntroMax),
      about: clampString(data.about, BLUEPRINT_LIMITS.aboutMax),
      languages: sanitizeStringArray(data.languages, 10, 40),
      yearsExperience: Math.max(0, Math.min(80, Number(data.yearsExperience) || 0)),
      expertise: sanitizeStringArray(data.expertise, 10, 60),
      interests: sanitizeStringArray(data.interests, 10, 60),
      startingPrice: Math.max(0, Math.min(500000, Number(data.startingPrice) || 0)),
      availability: clampString(data.availability || 'Flexible · By request', 120),
      availableDays: sanitizeStringArray(data.availableDays, 7, 20),
      updatedAt: serverTimestamp(),
    };
    if (safePhoto) payload.photoURL = safePhoto;

    if (existingSnap.exists()) {
      const prev = existingSnap.data() as HostProfile;
      const nextVerification: VerificationStatus =
        prev.verificationStatus === 'verified'
          ? 'verified'
          : data.requestVerification
          ? 'pending'
          : prev.verificationStatus;
      payload.verificationStatus = nextVerification;
      payload.experienceCount = prev.experienceCount;
      await updateDoc(doc(db, 'hosts', uid), payload);
      return { ...prev, ...payload } as HostProfile;
    } else {
      payload.verificationStatus = data.requestVerification ? 'pending' : 'unverified';
      payload.isDemo = false;
      payload.rating = 0;
      payload.reviewCount = 0;
      payload.experienceCount = 0;
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'hosts', uid), payload);
      return payload as unknown as HostProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Experiences ---
export async function fetchPublishedExperiences(): Promise<Experience[]> {
  try {
    const q = query(
      collection(db, 'experiences'),
      where('status', '==', 'published'),
      limit(50)
    );
    const snap = await getDocs(q);
    const liveExps = snap.docs.map((d) => d.data() as Experience);
    const mergedMap = new Map<string, Experience>();
    for (const demo of DEMO_EXPERIENCES) {
      mergedMap.set(demo.id, demo);
    }
    for (const live of liveExps) {
      mergedMap.set(live.id, live);
    }
    return Array.from(mergedMap.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'experiences');
  }
}

export async function fetchHostExperiences(hostUid: string): Promise<Experience[]> {
  try {
    const q = query(
      collection(db, 'experiences'),
      where('hostUid', '==', hostUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Experience);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'experiences');
  }
}

export async function saveExperienceListing(
  host: { uid: string; fullName: string; photoURL?: string },
  input: {
    id?: string;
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
    availableDates: string[];
    difficultyLevel: Experience['difficultyLevel'];
    included: string[];
    notIncluded: string[];
    safetyInfo: string;
    status: ExperienceStatus;
  }
): Promise<Experience> {
  const expId = input.id && isValidId(input.id) ? input.id : makeId('exp');
  const safePhotos = input.photos
    .map((p) => sanitizeImageUrl(p))
    .filter((p): p is string => Boolean(p))
    .slice(0, 6);
  const safeHostPhoto = sanitizeImageUrl(host.photoURL);

  const basePayload: Record<string, unknown> = {
    title: clampString(input.title, BLUEPRINT_LIMITS.expTitleMax),
    description: clampString(input.description, BLUEPRINT_LIMITS.expDescMax),
    destination: clampString(input.destination, 100),
    state: clampString(input.state, BLUEPRINT_LIMITS.stateMax),
    meetingLocation: clampString(input.meetingLocation, BLUEPRINT_LIMITS.meetingMax),
    category: input.category,
    photos: safePhotos.length > 0 ? safePhotos : ['svg://exp-custom-trail'],
    duration: clampString(input.duration, BLUEPRINT_LIMITS.durationMax),
    pricePerPerson: Math.max(0, Math.min(250000, Number(input.pricePerPerson) || 0)),
    groupSize: Math.max(1, Math.min(50, Math.round(Number(input.groupSize) || 1))),
    availableDates: sanitizeStringArray(input.availableDates, 20, 40),
    difficultyLevel: input.difficultyLevel,
    included: sanitizeStringArray(input.included, 15, 120),
    notIncluded: sanitizeStringArray(input.notIncluded, 15, 120),
    safetyInfo: clampString(input.safetyInfo, BLUEPRINT_LIMITS.safetyMax),
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'experiences', expId), basePayload);
      const updated = await getDoc(doc(db, 'experiences', expId));
      return updated.data() as Experience;
    } else {
      const createPayload: Record<string, unknown> = {
        ...basePayload,
        id: expId,
        hostId: host.uid,
        hostUid: host.uid,
        hostName: clampString(host.fullName, BLUEPRINT_LIMITS.fullNameMax),
        isDemo: false,
        rating: 0,
        reviewCount: 0,
        createdAt: serverTimestamp(),
      };
      if (safeHostPhoto) createPayload.hostPhoto = safeHostPhoto;
      await setDoc(doc(db, 'experiences', expId), createPayload);

      // Update host experience count if host doc exists
      const hostSnap = await getDoc(doc(db, 'hosts', host.uid));
      if (hostSnap.exists()) {
        const currentCount = (hostSnap.data() as HostProfile).experienceCount || 0;
        await updateDoc(doc(db, 'hosts', host.uid), {
          experienceCount: currentCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
      return createPayload as unknown as Experience;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `experiences/${expId}`);
  }
}

export async function updateExperienceStatus(experienceId: string, status: ExperienceStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'experiences', experienceId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `experiences/${experienceId}`);
  }
}

export async function deleteExperienceListing(experienceId: string, hostUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'experiences', experienceId));
    const hostSnap = await getDoc(doc(db, 'hosts', hostUid));
    if (hostSnap.exists()) {
      const currentCount = (hostSnap.data() as HostProfile).experienceCount || 0;
      await updateDoc(doc(db, 'hosts', hostUid), {
        experienceCount: Math.max(0, currentCount - 1),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `experiences/${experienceId}`);
  }
}

// --- Bookings ---
export async function createBookingRequest(params: {
  experience: Experience;
  traveller: { uid: string; fullName: string; photoURL?: string };
  preferredDate: string;
  travellersCount: number;
  message: string;
}): Promise<Booking> {
  const bookingId = makeId('bk');
  const count = Math.max(1, Math.min(30, Math.round(params.travellersCount)));
  const totalEstimate = Math.round(params.experience.pricePerPerson * count);
  const payload: Record<string, unknown> = {
    id: bookingId,
    experienceId: params.experience.id,
    experienceTitle: clampString(params.experience.title, 140),
    destination: clampString(params.experience.destination, 100),
    hostUid: params.experience.hostUid,
    hostName: clampString(params.experience.hostName, BLUEPRINT_LIMITS.fullNameMax),
    travellerUid: params.traveller.uid,
    travellerName: clampString(params.traveller.fullName, BLUEPRINT_LIMITS.fullNameMax),
    preferredDate: clampString(params.preferredDate, 40),
    travellersCount: count,
    totalEstimate,
    message: clampString(params.message, BLUEPRINT_LIMITS.bookingMsgMax),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const safeHostPhoto = sanitizeImageUrl(params.experience.hostPhoto);
  const safeTravPhoto = sanitizeImageUrl(params.traveller.photoURL);
  if (safeHostPhoto) payload.hostPhoto = safeHostPhoto;
  if (safeTravPhoto) payload.travellerPhoto = safeTravPhoto;

  try {
    await setDoc(doc(db, 'bookings', bookingId), payload);
    // Notify host if not a demo placeholder
    if (!params.experience.hostUid.startsWith('demo_')) {
      await createNotification({
        recipientUid: params.experience.hostUid,
        actorUid: params.traveller.uid,
        actorName: params.traveller.fullName,
        type: 'booking_request',
        title: 'New booking request',
        body: `${params.traveller.fullName} requested "${params.experience.title}" for ${params.preferredDate}.`,
        linkTab: 'host-dashboard',
      });
    }
    return payload as unknown as Booking;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
  }
}

export async function fetchTravellerBookings(uid: string): Promise<Booking[]> {
  try {
    const q = query(
      collection(db, 'bookings'),
      where('travellerUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Booking);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function fetchHostBookings(hostUid: string): Promise<Booking[]> {
  try {
    const q = query(
      collection(db, 'bookings'),
      where('hostUid', '==', hostUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Booking);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function updateBookingStatus(params: {
  booking: Booking;
  nextStatus: BookingStatus;
  suggestedDate?: string;
  hostNote?: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const path = `bookings/${params.booking.id}`;
  const patch: Record<string, unknown> = {
    status: params.nextStatus,
    updatedAt: serverTimestamp(),
  };
  if (params.suggestedDate !== undefined && params.suggestedDate.trim()) {
    patch.suggestedDate = clampString(params.suggestedDate, 40);
  }
  if (params.hostNote !== undefined && params.hostNote.trim()) {
    patch.hostNote = clampString(params.hostNote, 600);
  }

  try {
    await updateDoc(doc(db, 'bookings', params.booking.id), patch);
    const recipientUid =
      params.actorUid === params.booking.hostUid ? params.booking.travellerUid : params.booking.hostUid;
    if (!recipientUid.startsWith('demo_')) {
      await createNotification({
        recipientUid,
        actorUid: params.actorUid,
        actorName: params.actorName,
        type: 'booking_update',
        title: `Booking ${params.nextStatus}`,
        body: params.suggestedDate
          ? `${params.actorName} suggested ${params.suggestedDate} for "${params.booking.experienceTitle}".`
          : `${params.actorName} marked "${params.booking.experienceTitle}" as ${params.nextStatus}.`,
        linkTab: recipientUid === params.booking.travellerUid ? 'traveller-dashboard' : 'host-dashboard',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Real-Time Messaging ---
export function buildConversationId(uidA: string, uidB: string): string {
  const sorted = [sanitizeId(uidA), sanitizeId(uidB)].sort();
  return sanitizeId(`conv_${sorted[0]}__${sorted[1]}`);
}

export async function getOrCreateConversation(params: {
  traveller: { uid: string; fullName: string; photoURL?: string };
  host: { uid: string; fullName: string; photoURL?: string };
  bookingId?: string;
  experienceTitle?: string;
  initialMessage?: string;
}): Promise<Conversation> {
  const convId = buildConversationId(params.traveller.uid, params.host.uid);
  const convRef = doc(db, 'conversations', convId);

  try {
    const existing = await getDoc(convRef);
    if (existing.exists()) {
      return existing.data() as Conversation;
    }

    const currentUid = auth.currentUser?.uid || params.traveller.uid;
    const otherUid = currentUid === params.traveller.uid ? params.host.uid : params.traveller.uid;
    const starterText = clampString(
      params.initialMessage || `Namaste! I'd love to connect about your local experiences.`,
      400
    );

    const convPayload: Record<string, unknown> = {
      id: convId,
      travellerUid: params.traveller.uid,
      travellerName: clampString(params.traveller.fullName, BLUEPRINT_LIMITS.fullNameMax),
      hostUid: params.host.uid,
      hostName: clampString(params.host.fullName, BLUEPRINT_LIMITS.fullNameMax),
      lastMessage: starterText,
      lastSenderUid: currentUid,
      unreadBy: [otherUid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const travPhoto = sanitizeImageUrl(params.traveller.photoURL);
    const hostPhoto = sanitizeImageUrl(params.host.photoURL);
    if (travPhoto) convPayload.travellerPhoto = travPhoto;
    if (hostPhoto) convPayload.hostPhoto = hostPhoto;
    if (params.bookingId) convPayload.bookingId = clampString(params.bookingId, 128);
    if (params.experienceTitle) convPayload.experienceTitle = clampString(params.experienceTitle, 140);

    await setDoc(convRef, convPayload);

    const msgId = makeId('msg');
    const senderName = currentUid === params.traveller.uid ? params.traveller.fullName : params.host.fullName;
    const senderPhoto = currentUid === params.traveller.uid ? travPhoto : hostPhoto;
    const msgPayload: Record<string, unknown> = {
      id: msgId,
      conversationId: convId,
      senderUid: currentUid,
      senderName: clampString(senderName, BLUEPRINT_LIMITS.fullNameMax),
      text: starterText,
      createdAt: serverTimestamp(),
    };
    if (senderPhoto) msgPayload.senderPhoto = senderPhoto;
    await setDoc(doc(db, 'conversations', convId, 'messages', msgId), msgPayload);

    return convPayload as unknown as Conversation;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${convId}`);
  }
}

export function subscribeUserConversations(
  uid: string,
  onUpdate: (items: Conversation[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  let asTraveller: Conversation[] = [];
  let asHost: Conversation[] = [];

  const emit = () => {
    const map = new Map<string, Conversation>();
    for (const c of [...asTraveller, ...asHost]) {
      map.set(c.id, c);
    }
    const sorted = Array.from(map.values()).sort((a, b) => {
      const ta = (a.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
      const tb = (b.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
      return tb - ta;
    });
    onUpdate(sorted);
  };

  const q1 = query(collection(db, 'conversations'), where('travellerUid', '==', uid), limit(30));
  const q2 = query(collection(db, 'conversations'), where('hostUid', '==', uid), limit(30));

  const unsub1 = onSnapshot(
    q1,
    (snap) => {
      asTraveller = snap.docs.map((d) => d.data() as Conversation);
      emit();
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'conversations');
    }
  );

  const unsub2 = onSnapshot(
    q2,
    (snap) => {
      asHost = snap.docs.map((d) => d.data() as Conversation);
      emit();
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'conversations');
    }
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export function subscribeConversationMessages(
  conversationId: string,
  onUpdate: (messages: Message[]) => void
): Unsubscribe {
  const path = `conversations/${conversationId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as Message));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function sendChatMessage(params: {
  conversation: Conversation;
  sender: { uid: string; fullName: string; photoURL?: string };
  text: string;
}): Promise<void> {
  const trimmed = clampString(params.text, BLUEPRINT_LIMITS.chatTextMax);
  if (!trimmed) return;
  const msgId = makeId('msg');
  const otherUid =
    params.sender.uid === params.conversation.travellerUid
      ? params.conversation.hostUid
      : params.conversation.travellerUid;

  const msgPayload: Record<string, unknown> = {
    id: msgId,
    conversationId: params.conversation.id,
    senderUid: params.sender.uid,
    senderName: clampString(params.sender.fullName, BLUEPRINT_LIMITS.fullNameMax),
    text: trimmed,
    createdAt: serverTimestamp(),
  };
  const safePhoto = sanitizeImageUrl(params.sender.photoURL);
  if (safePhoto) msgPayload.senderPhoto = safePhoto;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'conversations', params.conversation.id, 'messages', msgId), msgPayload);
    batch.update(doc(db, 'conversations', params.conversation.id), {
      lastMessage: clampString(trimmed, 400),
      lastSenderUid: params.sender.uid,
      unreadBy: [otherUid],
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${params.conversation.id}/messages/${msgId}`);
  }
}

export async function markConversationRead(conversation: Conversation, uid: string): Promise<void> {
  if (!conversation.unreadBy.includes(uid)) return;
  try {
    await updateDoc(doc(db, 'conversations', conversation.id), {
      unreadBy: conversation.unreadBy.filter((id) => id !== uid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversation.id}`);
  }
}

// --- Reviews ---
export async function fetchAllReviews(): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), limit(50));
    const snap = await getDocs(q);
    const live = snap.docs.map((d) => d.data() as Review);
    const map = new Map<string, Review>();
    for (const demo of DEMO_REVIEWS) map.set(demo.id, demo);
    for (const r of live) map.set(r.id, r);
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function submitVerifiedReview(params: {
  booking: Booking;
  traveller: { uid: string; fullName: string; photoURL?: string };
  overallRating: number;
  experienceQuality: number;
  hostBehaviour: number;
  valueForMoney: number;
  feedback: string;
}): Promise<Review> {
  const reviewId = params.booking.id;
  const payload: Record<string, unknown> = {
    id: reviewId,
    bookingId: params.booking.id,
    experienceId: params.booking.experienceId,
    experienceTitle: clampString(params.booking.experienceTitle, 140),
    hostUid: params.booking.hostUid,
    hostName: clampString(params.booking.hostName, BLUEPRINT_LIMITS.fullNameMax),
    travellerUid: params.traveller.uid,
    travellerName: clampString(params.traveller.fullName, BLUEPRINT_LIMITS.fullNameMax),
    overallRating: Math.max(1, Math.min(5, Number(params.overallRating))),
    experienceQuality: Math.max(1, Math.min(5, Number(params.experienceQuality))),
    hostBehaviour: Math.max(1, Math.min(5, Number(params.hostBehaviour))),
    valueForMoney: Math.max(1, Math.min(5, Number(params.valueForMoney))),
    feedback: clampString(params.feedback, BLUEPRINT_LIMITS.reviewFeedbackMax),
    createdAt: serverTimestamp(),
  };
  const safePhoto = sanitizeImageUrl(params.traveller.photoURL);
  if (safePhoto) payload.travellerPhoto = safePhoto;

  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
    if (!params.booking.hostUid.startsWith('demo_')) {
      await createNotification({
        recipientUid: params.booking.hostUid,
        actorUid: params.traveller.uid,
        actorName: params.traveller.fullName,
        type: 'review',
        title: 'New experience review',
        body: `${params.traveller.fullName} rated "${params.booking.experienceTitle}" ${params.overallRating}/5.`,
        linkTab: 'host-dashboard',
      });
    }
    return payload as unknown as Review;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

// --- Favorites ---
export async function fetchUserFavorites(uid: string): Promise<Favorite[]> {
  try {
    const q = query(collection(db, 'favorites'), where('uid', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Favorite);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'favorites');
  }
}

export async function toggleFavoriteItem(params: {
  uid: string;
  itemType: Favorite['itemType'];
  itemId: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  location?: string;
  currentlySaved: boolean;
}): Promise<boolean> {
  const favId = sanitizeId(`${params.uid}_${params.itemType}_${params.itemId}`);
  try {
    if (params.currentlySaved) {
      await deleteDoc(doc(db, 'favorites', favId));
      return false;
    }
    const payload: Record<string, unknown> = {
      id: favId,
      uid: params.uid,
      itemType: params.itemType,
      itemId: sanitizeId(params.itemId),
      title: clampString(params.title, 140),
      createdAt: serverTimestamp(),
    };
    if (params.subtitle) payload.subtitle = clampString(params.subtitle, 180);
    const safeImg = sanitizeImageUrl(params.imageUrl);
    if (safeImg) payload.imageUrl = safeImg;
    if (params.location) payload.location = clampString(params.location, 120);
    await setDoc(doc(db, 'favorites', favId), payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `favorites/${favId}`);
  }
}

// --- Notifications ---
export async function createNotification(params: {
  recipientUid: string;
  actorUid: string;
  actorName: string;
  type: NotificationItem['type'];
  title: string;
  body: string;
  linkTab?: string;
}): Promise<void> {
  const notifId = makeId('ntf');
  const payload: Record<string, unknown> = {
    id: notifId,
    recipientUid: sanitizeId(params.recipientUid),
    actorUid: sanitizeId(params.actorUid),
    actorName: clampString(params.actorName, BLUEPRINT_LIMITS.fullNameMax),
    type: params.type,
    title: clampString(params.title, 140),
    body: clampString(params.body, 400),
    read: false,
    createdAt: serverTimestamp(),
  };
  if (params.linkTab) payload.linkTab = clampString(params.linkTab, 60);
  try {
    await setDoc(doc(db, 'notifications', notifId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
  }
}

export function subscribeUserNotifications(
  uid: string,
  onUpdate: (items: NotificationItem[]) => void
): Unsubscribe {
  const q = query(collection(db, 'notifications'), where('recipientUid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as NotificationItem);
      items.sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
        const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
        return tb - ta;
      });
      onUpdate(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'notifications');
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// --- Reports & Admin ---
export async function submitReport(params: {
  reporter: { uid: string; fullName: string };
  targetType: Report['targetType'];
  targetId: string;
  targetTitle: string;
  reason: string;
  details: string;
}): Promise<void> {
  const reportId = makeId('rep');
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      reporterUid: params.reporter.uid,
      reporterName: clampString(params.reporter.fullName, BLUEPRINT_LIMITS.fullNameMax),
      targetType: params.targetType,
      targetId: sanitizeId(params.targetId),
      targetTitle: clampString(params.targetTitle, 160),
      reason: clampString(params.reason, 120),
      details: clampString(params.details, BLUEPRINT_LIMITS.reportDetailsMax),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }
}

export async function fetchAdminDashboardData(): Promise<{
  users: UserAccount[];
  hosts: HostProfile[];
  experiences: Experience[];
  reports: Report[];
  bookings: Booking[];
}> {
  try {
    const [usersSnap, hostsSnap, expSnap, reportsSnap, bookingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(50))),
      getDocs(query(collection(db, 'hosts'), limit(50))),
      getDocs(query(collection(db, 'experiences'), limit(50))),
      getDocs(query(collection(db, 'reports'), limit(50))),
      getDocs(query(collection(db, 'bookings'), limit(50))),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserAccount),
      hosts: hostsSnap.docs.map((d) => d.data() as HostProfile),
      experiences: expSnap.docs.map((d) => d.data() as Experience),
      reports: reportsSnap.docs.map((d) => d.data() as Report),
      bookings: bookingsSnap.docs.map((d) => d.data() as Booking),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

export async function adminSetHostVerification(
  hostId: string,
  hostUid: string,
  status: VerificationStatus,
  adminUid: string,
  adminName: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'hosts', hostId), {
      verificationStatus: status,
      updatedAt: serverTimestamp(),
    });
    if (!hostUid.startsWith('demo_')) {
      await createNotification({
        recipientUid: hostUid,
        actorUid: adminUid,
        actorName: adminName,
        type: 'verification',
        title: `Host verification ${status}`,
        body:
          status === 'verified'
            ? 'Your local host profile has been verified by Pagdandi.'
            : `Your verification status was updated to ${status}.`,
        linkTab: 'host-dashboard',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `hosts/${hostId}`);
  }
}

export async function adminToggleUserSuspension(uid: string, suspended: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      suspended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: Report['status'],
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNote: clampString(adminNote, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function seedDemoCatalogToFirestore(): Promise<number> {
  try {
    const batch = writeBatch(db);
    let count = 0;
    for (const host of DEMO_HOSTS) {
      batch.set(doc(db, 'hosts', host.id), {
        ...host,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }
    for (const exp of DEMO_EXPERIENCES) {
      batch.set(doc(db, 'experiences', exp.id), {
        ...exp,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'hosts_and_experiences_seed');
  }
}
