import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getFirebaseEnvConfig } from '../../config/env';

let cachedApp: FirebaseApp | null = null;
let initError: string | null = null;

export const getMobileFirebaseApp = (): {
  app: FirebaseApp | null;
  isConfigured: boolean;
  missingKeys: string[];
  error: string | null;
} => {
  const { config, isConfigured, missingKeys } = getFirebaseEnvConfig();

  if (!isConfigured) {
    return {
      app: null,
      isConfigured: false,
      missingKeys,
      error: null,
    };
  }

  if (cachedApp) {
    return {
      app: cachedApp,
      isConfigured: true,
      missingKeys: [],
      error: initError,
    };
  }

  try {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
    initError = null;
  } catch (err) {
    initError =
      err instanceof Error ? err.message : 'Failed to initialize Firebase';
  }

  return {
    app: cachedApp,
    isConfigured: true,
    missingKeys: [],
    error: initError,
  };
};