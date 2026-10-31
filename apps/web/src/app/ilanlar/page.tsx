import { Suspense } from "react";
import ListingsClient from "./ListingsClient";

export default function ListingsPage() {
  return <Suspense fallback={<main className="container listing-top"><h1>İlanlar yükleniyor…</h1></main>}><ListingsClient /></Suspense>;
}
