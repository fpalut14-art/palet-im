import type { FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth } from "firebase/auth";
import * as nativeAuth from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

export function createPlatformAuth(app: FirebaseApp) {
  // Metro resolves the React Native Firebase entry, which includes the persistence factory.
  const authPackage = nativeAuth as typeof nativeAuth & {
    getReactNativePersistence(storage: typeof AsyncStorage): NonNullable<Parameters<typeof initializeAuth>[1]>["persistence"];
  };
  try {
    return initializeAuth(app, { persistence: authPackage.getReactNativePersistence(AsyncStorage) });
  } catch (cause) {
    if (typeof cause === "object" && cause && "code" in cause && cause.code === "auth/already-initialized") return getAuth(app);
    throw cause;
  }
}
