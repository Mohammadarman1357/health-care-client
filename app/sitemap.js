export default function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://healthcarearman.vercel.app';
  const routes = [
    '',
    '/doctors',
    '/specialties',
    '/hospitals',
    '/how-it-works',
    '/about',
    '/contact',
    '/faq',
    '/privacy',
    '/terms',
    '/login',
    '/register',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/doctors' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}
