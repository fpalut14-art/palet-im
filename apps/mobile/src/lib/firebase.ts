import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, onIdTokenChanged, type User } from "firebase/auth";
import { connectFirestoreEmulator, doc, getFirestore, onSnapshot, type Timestamp } from "firebase/firestore";
import { connectFunctionsEmulator, getFunctions, httpsCallable } from "firebase/functions";
import { createPlatformAuth } from "./platform-auth";

export const localEmulator = __DEV__ && process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === "true";
const config = localEmulator ? {
  apiKey: "demo-paletcim-key", authDomain: "demo-paletcim.firebaseapp.com", projectId: "demo-paletcim",
  storageBucket: "demo-paletcim.appspot.com", messagingSenderId: "100000000000", appId: "1:100000000000:web:demo",
} : {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
export const firebaseReady = Object.values(config).every(Boolean);
const app = firebaseReady ? (getApps().length ? getApp() : initializeApp(config)) : null;
export const auth = app ? createPlatformAuth(app) : null;
export const db = app ? getFirestore(app) : null;
const functions = app ? getFunctions(app, "europe-west1") : null;
const runtime = globalThis as typeof globalThis & { paletcimConnected?: boolean };
if (localEmulator && auth && db && functions && !runtime.paletcimConnected) {
  const host = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST || (Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1");
  connectAuthEmulator(auth, "http://" + host + ":9099", { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
  connectFunctionsEmulator(functions, host, 5001);
  runtime.paletcimConnected = true;
}

export function useAccount() {
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(false);
  const [checking, setChecking] = useState(Boolean(auth));
  const [membership, setMembership] = useState<{ uid: string; active: boolean }>();
  useEffect(() => auth ? onIdTokenChanged(auth, (next) => {
    setUser(next); setVerified(Boolean(next?.emailVerified)); setChecking(false);
  }) : undefined, []);
  useEffect(() => {
    if (!user || !db) return;
    return onSnapshot(doc(db, "users", user.uid), (snap) => {
      const expiry = snap.get("membershipExpiresAt") as Timestamp | undefined;
      setMembership({ uid: user.uid, active: snap.get("membershipStatus") === "active" && (!expiry || expiry.toMillis() > Date.now()) });
    }, () => setMembership({ uid: user.uid, active: false }));
  }, [user]);
  return { user, checking, paid: Boolean(verified && membership?.uid === user?.uid && membership?.active) };
}

export async function invoke<T>(name: string, input: Record<string, unknown>) {
  if (!functions) throw new Error("Bağlantı yapılandırılmadı.");
  return (await httpsCallable<Record<string, unknown>, T>(functions, name)(input)).data;
}
