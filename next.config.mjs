/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Serve TikTok Shop CDN images from their original URLs (no proxying or re-encoding).
    unoptimized: true,
    remotePatterns: [{ protocol: 'https', hostname: '*.ibyteimg.com' }],
  },
}

export default nextConfig
