export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const readEnv = (key: string): string => {
  const val = process.env[key];
  return typeof val === 'string' ? val.trim() : '';
};

export const getFirebaseEnvConfig = (): {
  config: FirebaseEnvConfig;
  isConfigured: boolean;
  missingKeys: string[];
} => {
  const rawEntries: [keyof FirebaseEnvConfig, string][] = [
    ['apiKey', 'EXPO_PUBLIC_FIREBASE_API_KEY'],
    ['authDomain', 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'],
    ['projectId', 'EXPO_PUBLIC_FIREBASE_PROJECT_ID'],
    ['storageBucket', 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'],
    ['messagingSenderId', 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'],
    ['appId', 'EXPO_PUBLIC_FIREBASE_APP_ID'],
  ];

  const config: FirebaseEnvConfig = {
    apiKey: readEnv('EXPO_PUBLIC_FIREBASE_API_KEY'),
    authDomain: readEnv('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
    projectId: readEnv('EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
    storageBucket: readEnv('EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: readEnv('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
    appId: readEnv('EXPO_PUBLIC_FIREBASE_APP_ID'),
  };

  const missingKeys = rawEntries
    .filter(([, envKey]) => !readEnv(envKey))
    .map(([, envKey]) => envKey);

  return {
    config,
    isConfigured: missingKeys.length === 0,
    missingKeys,
  };
};