import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

// 'unsafe-inline' reste nécessaire aux scripts de démarrage de Next.js : les
// remplacer par un jeton par requête interdirait la mise en cache des pages.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self'",
  `connect-src 'self'${isDev ? ' ws:' : ''}`,
  'frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://w.soundcloud.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ['sharp', 'pg', 'nodemailer', 'stripe'],
  // Next.js garde aussi les pages « introuvable » : avec les 50 Mo habituels, un robot
  // essayant quelques milliers d'adresses saturait les 320 Mo du conteneur. 8 Mo
  // suffisent aux pages d'un petit site.
  cacheMaxMemorySize: 8 * 1024 * 1024,
  experimental: {
    cpus: 1,
    serverActions: { bodySizeLimit: '3mb' },
    // Cache des pages en mémoire seulement : sur disque, une page périmée
    // réapparaissait après un redémarrage, la liste des pages à refaire étant perdue.
    isrFlushToDisk: false,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        source: '/manage/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
    ]
  },
}

export default nextConfig
