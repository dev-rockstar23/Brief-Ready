// Local-only: Base44 client replaced with a no-op stub.
// The app no longer uses the Base44 SDK — this file is kept so existing
// imports don't break, but nothing here makes network calls.
export const base44 = {
  auth: {
    me: async () => null,
    logout: async () => {},
  },
  entities: {},
};
