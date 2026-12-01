"use client";

import { useSyncExternalStore } from "react";

const eventName = "paletcim-theme";
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", callback);
  };
}
function theme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export default function ThemeToggle() {
  const current = useSyncExternalStore(subscribe, theme, () => "dark");
  return <button type="button" className="theme-toggle" onClick={() => {
    const next = theme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(eventName, next); } catch { /* Browser storage can be disabled. */ }
    window.dispatchEvent(new Event(eventName));
  }}>{current === "dark" ? "Açık tema" : "Koyu tema"}</button>;
}
