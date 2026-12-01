import type { FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";

export function createPlatformAuth(app: FirebaseApp) {
  return getAuth(app);
}
