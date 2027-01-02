const path = require('path')

const ckeditorCss = path.join(__dirname, 'node_modules/ckeditor5/dist/ckeditor5.css')
const ckeditorWatchdog = path.join(__dirname, 'node_modules/@ckeditor/ckeditor5-watchdog')

const nextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'avatars.githubusercontent.com', pathname: '/**' },
      { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
    ],
    formats: ['image/avif', 'image/webp'],
    // In development, serve images straight from their URLs. The local optimizer cache breaks on
    // external drives (macOS writes ._ sidecar files into it). Production keeps optimization on.
    unoptimized: process.env.NODE_ENV === 'development',
  },
  // Renamed from experimental.serverComponentsExternalPackages in Next 15
  serverExternalPackages: ['mongodb'],
  transpilePackages: ['@ckeditor/ckeditor5-react'],
  webpack(config, { dev }) {
    if (dev) {
      // Reduce CPU/memory from file watching
      config.watchOptions = {
        poll: 2000, // check every 2 seconds
        aggregateTimeout: 300, // wait before rebuilding
        ignored: ['**/node_modules'],
      };
    }

    config.resolve.alias = {
      ...config.resolve.alias,
      'ckeditor5/ckeditor5.css': ckeditorCss,
      'ckeditor5/dist/ckeditor5.css': ckeditorCss,
      '@ckeditor/ckeditor5-watchdog': ckeditorWatchdog,
    }

    return config;
  },
  onDemandEntries: {
    maxInactiveAge: 10000,
    pagesBufferLength: 2,
  },
  async rewrites() {
    return ["/login", "/dashboard/:path*"].map(source => ({source, destination: "/leads/index.html"}))
  },
  async redirects() {
    return [{ source: "/leads", destination: "/leads/index.html", permanent: false }]
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "ALLOWALL" },
          { key: "Content-Security-Policy", value: "frame-ancestors *;" },
          { key: "Access-Control-Allow-Origin", value: process.env.CORS_ORIGINS || "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, PUT, DELETE, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "*" },
        ],
      },
      {
        source: "/leads/sw.js",
        headers: [{ key: "Service-Worker-Allowed", value: "/" }],
      },
      ...["/login", "/dashboard/:path*", "/leads/:path*"].map(source => ({
        source,
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'" },
          { key: "Cache-Control", value: "no-cache" },
        ],
      })),
      {
        source: "/api/mobile/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      // Admin must never be framed (clickjacking) or cached. Later entries
      // override the same header keys from the catch-all above.
      {
        source: "/studio-465276/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none';" },
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

module.exports = nextConfig;
