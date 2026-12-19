// Runtime configuration (editable at deploy time without rebuilding the app).
// Leave values empty to derive them from the page URL.
window.__MEDNEXUS_CONFIG__ = {
  apiUrl: '/api',
  reverb: {
    key: 'mednexus-key',
    host: '',      // defaults to the page host
    port: 0,       // defaults to the page port
    scheme: '',    // 'http' | 'https', defaults to the page scheme
  },
};
