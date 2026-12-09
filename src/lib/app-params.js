// Returns the Base44 app parameters from Vite env variables.
// base44Client.js destructures { appId, token, functionsVersion, appBaseUrl }.
// authMfa.js calls getAppParams().appId.
// All env vars may be absent (e.g. in tests or non-Base44 dev environments).
export function getAppParams() {
  return {
    appId: import.meta.env.VITE_BASE44_APP_ID ?? "",
    token: import.meta.env.VITE_BASE44_APP_TOKEN ?? undefined,
    functionsVersion: import.meta.env.VITE_BASE44_FUNCTIONS_VERSION ?? undefined,
    appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL ?? "",
  };
}
