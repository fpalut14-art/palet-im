"use client";

import { useEffect, useState } from "react";
import { onIdTokenChanged, type User } from "firebase/auth";
import { doc, onSnapshot, type Timestamp } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { auth, db, functions } from "./firebase";

type Member = { membershipStatus?: string; membershipExpiresAt?: Timestamp; role?: string };

export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  useEffect(() => auth ? onIdTokenChanged(auth, (next) => { setUser(next); setLoading(false); }) : undefined, []);
  return { user, loading };
}

export function useMembership(uid: string | undefined) {
  const now = useClock();
  const [record, setRecord] = useState<{ uid: string; member?: Member; error?: string }>();
  useEffect(() => {
    if (!uid || !db) return;
    return onSnapshot(doc(db, "users", uid), (snapshot) => setRecord({ uid, member: snapshot.data() as Member | undefined }),
      () => setRecord({ uid, error: "Üyelik bilgileri alınamadı." }));
  }, [uid]);
  const current = record?.uid === uid ? record : undefined;
  const active = current?.member?.membershipStatus === "active" &&
    (!current.member.membershipExpiresAt || current.member.membershipExpiresAt.toMillis() > now);
  return { active, member: current?.member, error: current?.error, checking: Boolean(uid && db && !current) };
}

export function useClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export async function invoke<Result = unknown>(name: string, data: Record<string, unknown>) {
  if (!functions) throw new Error("Sunucu bağlantısı yapılandırılmadı.");
  return (await httpsCallable<Record<string, unknown>, Result>(functions, name)(data)).data;
}

export function readableError(cause: unknown) {
  if (cause instanceof Error && cause.message && !cause.message.startsWith("Firebase:")) return cause.message;
  return "İşlem tamamlanamadı. Bağlantınızı ve hesap yetkinizi kontrol edin.";
}
