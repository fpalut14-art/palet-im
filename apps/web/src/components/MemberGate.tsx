"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { auth } from "@/lib/firebase";
import { useMembership, useSession } from "@/lib/session";

export default function MemberGate({ children, paid = true }: {
  children: (uid: string) => ReactNode; paid?: boolean;
}) {
  const { user, loading } = useSession();
  const membership = useMembership(paid ? user?.uid : undefined);
  if (!auth) return <p className="workspace-panel">Hesap bağlantısı yapılandırılmadı.</p>;
  if (loading || membership.checking) return <p className="workspace-panel" role="status">Hesap bilgileri yükleniyor…</p>;
  if (!user) return <div className="workspace-panel"><p>Devam etmek için oturum açın.</p><Link className="button primary" href="/giris">Giriş yap</Link></div>;
  if (membership.error) return <p role="alert">{membership.error}</p>;
  if (paid && (!membership.active || !user.emailVerified)) return <div className="workspace-panel">
    <p>Bu işlem için doğrulanmış e-posta adresi ve aktif üyelik gerekir.</p>
    <Link className="button primary" href="/odeme">Üyeliğimi incele</Link>
  </div>;
  return children(user.uid);
}
