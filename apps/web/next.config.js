/** @type {import('next').NextConfig} */

// ── Single source of truth for image hosts ───────────────────────
const ALLOWED_IMAGE_HOSTS = [
  'firebasestorage.googleapis.com',        // Firebase Storage
  'lh3.googleusercontent.com',             // Google user avatars
  '*.public.blob.vercel-storage.com',      // @vercel/blob
  'your-project.livekit.cloud',            // if LiveKit serves images
  'images.unsplash.com',                   // only if you really use it
];

const nextConfig = {
  // ── Type safety ────────────────────────────────────────────────
  // ⚠️  Flip to `false` AFTER running `npx tsc --noEmit` and fixing
  //     the errors it reports. Leaving `true` ships broken types.
  typescript: {
    ignoreBuildErrors: false,
  },

  // ── ESLint ─────────────────────────────────────────────────────
  // Run lint in CI, not in build, so lint errors don't block deploys.
  eslint: {
    ignoreDuringBuilds: true,    // ← or false, your call
  },

  // ── Image optimization allow-list ──────────────────────────────
  images: {
    remotePatterns: ALLOWED_IMAGE_HOSTS.map((hostname) => ({
      protocol: 'https',
      hostname,
    })).concat([
      { protocol: 'http', hostname: 'localhost' },
    ]),
    // Optional: cap the sizes to prevent cost spikes from huge requests
    deviceSizes: [320, 420, 640, 768, 1024, 1280, 1536, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },

  // ── Runtime deps that need `require()` at runtime ──────────────
  serverExternalPackages: [
    'firebase-admin',
    'firebase-admin/app',
    'firebase-admin/auth',
    'firebase-admin/firestore',
    'jwks-rsa',
    'jose',
  ],

  // ── Redirects / clean URLs (optional but nice) ─────────────────
  async redirects() {
    return [
      { source: '/', destination: '/sv', permanent: false },
      { source: '/om-oss', destination: '/sv/om-oss', permanent: false },
      { source: '/login', destination: '/sv/auth/login', permanent: false },
    ];
  },

  // ── Security headers ───────────────────────────────────────────
  async headers() {
    return [
      // 1. General security headers (every response)
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value:
            'camera=(self), microphone=(self), geolocation=(), payment=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'Strict-Transport-Security', value:
            'max-age=63072000; includeSubDomains; preload' },   // only under HTTPS
        ],
      },

      // 2. Do NOT cache the debug route (if you keep it)
      {
        source: '/api/debug',
        headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
      },

      // 3. Content-Security-Policy — THIS IS THE HARDEST HEADER.
      //    Start in Report-Only mode for a week, watch violations,
      //    then promote to enforcing. See §3 for the full plan.
      //
      // {
      //   source: '/(.*)',
      //   headers: [
      //     {
      //       key: 'Content-Security-Policy-Report-Only',
      //       value: buildCSP(),
      //     },
      //   ],
      // },
    ];
  },
};

module.exports = nextConfig;