import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tankful',
    short_name: 'Tankful',
    description: 'How much chlorine does your water tank need?',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#a9e0ff',
    theme_color: '#7fd2ff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
