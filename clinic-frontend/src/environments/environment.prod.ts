export const environment = {
  production: true,
  // The Vercel rewrite in vercel.json proxies /api to the Render backend,
  // so the deployed app always talks to its own /api path (no CORS issues).
  apiUrl: '/api',
  // Demo deployment: shows demo sign-in buttons. Set to false (and set SEED_DEMO=false on the backend) before real patients use it.
  demoLogins: true,
};
