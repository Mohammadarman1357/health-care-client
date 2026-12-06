export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://healthcarearman.vercel.app';
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard/', '/telemedicine/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
