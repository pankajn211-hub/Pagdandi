import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '@/src/lib/firebase';
import {
  activateOrRequestHostRole,
  createUserAccountAndProfile,
  fetchUserAccount,
} from '@/src/services/travelService';
import type { AccountType, UserAccount } from '@/src/types/travel';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  isAdmin: boolean;
  emailVerified: boolean;
  signInWithGoogle: (preferredRole?: AccountType) => Promise<void>;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    fullName: string;
    accountType: AccountType;
  }) => Promise<{ needsVerification: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthAndProfile: () => Promise<void>;
  signOutUser: () => Promise<void>;
  upgradeToHostRole: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PENDING_ROLE_KEY = 'pagdandi_pending_role_';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const syncProfileForUser = useCallback(async (u: User | null, fallbackRole?: AccountType) => {
    if (!u || !u.emailVerified) {
      setUserAccount(null);
      setIsAdmin(false);
      return;
    }

    let account = await fetchUserAccount(u.uid);
    if (!account) {
      const storedRole = window.localStorage.getItem(`${PENDING_ROLE_KEY}${u.uid}`) as AccountType | null;
      const role: AccountType = fallbackRole || storedRole || 'traveller';
      account = await createUserAccountAndProfile({
        uid: u.uid,
        email: u.email || 'user@pagdandi.local',
        fullName: u.displayName || u.email?.split('@')[0] || 'Traveller',
        photoURL: u.photoURL || undefined,
        accountType: role,
      });
      window.localStorage.removeItem(`${PENDING_ROLE_KEY}${u.uid}`);
    }
    setUserAccount(account);

    let adminFlag = u.email === 'pankajn211@gmail.com' && u.emailVerified;
    if (!adminFlag) {
      try {
        const adminDoc = await getDoc(doc(db, 'admins', u.uid));
        adminFlag = adminDoc.exists();
      } catch {
        adminFlag = false;
      }
    }
    setIsAdmin(adminFlag);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);
      try {
        await syncProfileForUser(u);
      } catch (err) {
        console.error('Failed to sync profile:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [syncProfileForUser]);

  const signInWithGoogle = useCallback(
    async (preferredRole: AccountType = 'traveller') => {
      const result = await signInWithPopup(auth, googleProvider);
      window.localStorage.setItem(`${PENDING_ROLE_KEY}${result.user.uid}`, preferredRole);
      await syncProfileForUser(result.user, preferredRole);
    },
    [syncProfileForUser]
  );

  const signUpWithEmail = useCallback(
    async (params: {
      email: string;
      password: string;
      fullName: string;
      accountType: AccountType;
    }) => {
      const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
      await updateProfile(cred.user, { displayName: params.fullName.trim() });
      window.localStorage.setItem(`${PENDING_ROLE_KEY}${cred.user.uid}`, params.accountType);
      await sendEmailVerification(cred.user);
      return { needsVerification: !cred.user.emailVerified };
    },
    []
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await syncProfileForUser(cred.user);
    },
    [syncProfileForUser]
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshAuthAndProfile = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      const reloaded = auth.currentUser;
      setFirebaseUser(reloaded);
      await syncProfileForUser(reloaded);
    }
  }, [syncProfileForUser]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUserAccount(null);
    setIsAdmin(false);
  }, []);

  const upgradeToHostRole = useCallback(async () => {
    if (!firebaseUser || !userAccount) return;
    await activateOrRequestHostRole(firebaseUser.uid, userAccount);
    await refreshAuthAndProfile();
  }, [firebaseUser, userAccount, refreshAuthAndProfile]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userAccount,
        isAdmin,
        emailVerified: Boolean(firebaseUser?.emailVerified),
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        resetPassword,
        resendVerificationEmail,
        refreshAuthAndProfile,
        signOutUser,
        upgradeToHostRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
