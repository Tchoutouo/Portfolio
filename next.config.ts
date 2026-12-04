import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Image autonome pour le conteneur Docker du VPS.
  output: 'standalone',
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
