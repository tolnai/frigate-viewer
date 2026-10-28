// No-op stand-in for @react-native-firebase/crashlytics (removed in this fork).
const instance = {
  log: (_message: string) => {},
  recordError: (_error: Error, _jsErrorName?: string) => {},
  setAttributes: async (_attributes: Record<string, string>) => {},
  setCrashlyticsCollectionEnabled: async (_enabled: boolean) => {},
};

export default function crashlytics() {
  return instance;
}
