import type { MetadataRoute } from 'next';

/** Lets students add the Studio to the Home Screen. iPhones only allow notifications from there. */
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'PTE Studio by SmartLabs', short_name: 'PTE Studio', id: '/', start_url: '/', display: 'standalone', background_color: '#f5f9ff', theme_color: '#f5f9ff',
    icons: [{ src: '/studio/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/studio/icon-512.png', sizes: '512x512', type: 'image/png' }] };
}
