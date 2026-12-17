const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,

  /**
   * Overridable so a verification or CI build can run alongside a live
   * `next dev` without both fighting over the same output directory, which
   * corrupts chunks and surfaces as "originalFactory is undefined".
   *   NEXT_DIST_DIR=.next-verify npm run build
   */
  distDir: process.env.NEXT_DIST_DIR || ".next",

  images: {
    // Ad photos + banner art all live on Cloudinary.
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      { protocol: "https", hostname: "ui-avatars.com", pathname: "/**" },
    ],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 828, 1080, 1280, 1600, 1920],
    imageSizes: [64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  // Server-side fetch of every backend endpoint happens in one origin.
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },

  // Expose the configured backend host for the admin environment readout only.
  // Browser API calls still go through the same-origin rewrite below.
  env: {
    NEXT_PUBLIC_BACKEND_URL:
      process.env.API_BASE_URL ||
      "https://apsara-backend-production.up.railway.app",
  },

  /**
   * Browser calls stay same-origin. Next forwards them to whichever backend
   * API_BASE_URL points at, so local development cannot accidentally hit the
   * live production API from a stale client bundle.
   */
  async rewrites() {
    const backend = (
      process.env.API_BASE_URL ||
      "https://apsara-backend-production.up.railway.app"
    ).replace(/\/$/, "");

    return [
      {
        source: "/api/v1/:path*",
        destination: `${backend}/api/v1/:path*`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
