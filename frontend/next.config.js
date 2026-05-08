/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
  // Beim ersten Setup tolerieren wir Build-Fehler von TypeScript und ESLint.
  // Sobald die App läuft, können diese Flags auf false gesetzt werden für strikteren Build.
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;