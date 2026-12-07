const origin = 'https://mixtape-6otb.onrender.com'
const artwork = origin + '/art/mixtape-social.jpg'
const artDescription =
  'A pink cassette, iridescent CD, wrapped gift and sunset photograph.'

export const publicPages = [
  {
    key: 'home',
    path: '/',
    title: 'Mixtape | Personalized Digital Music Gifts',
    description:
      'Make someone a digital mixtape with songs, handwritten-style notes and a cover photo. Choose a cassette, CD, vinyl record or gift box and share it with one link.',
  },
  {
    key: 'create',
    path: '/create',
    title: 'Create a Personalized Mixtape | Mixtape',
    description:
      'Build a music gift in five steps. Choose up to 15 Spotify tracks, add a note to each song, design the cover and share your finished mixtape. No account needed.',
  },
  {
    key: 'sample',
    path: '/sample',
    title: 'Open a Sample Cassette Music Gift | Mixtape',
    description:
      'Unwrap a sample cassette and hear how a digital mixtape feels. Explore the songs, personal notes and artwork before making a music gift of your own.',
  },
]
const privatePage = {
  key: 'private',
  title: 'A Personal Music Gift | Mixtape',
  description: 'A personal music gift made with Mixtape.',
}
const missingPage = {
  key: 'missing',
  title: 'Page Not Found | Mixtape',
  description:
    'Find your way back to Mixtape to create or explore a digital music gift.',
}

export function pageFor(pathname) {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  return (
    publicPages.find((page) => page.path === path) ||
    (/^\/(?:m|edit)\/[^/]+$/.test(path) ||
    path === '/success' ||
    path === '/deleted'
      ? privatePage
      : missingPage)
  )
}

// All interpolated values come from the fixed page definitions above. Personal
// URLs, query parameters and gift records never enter the head.
export function headMarkup(page) {
  const canonical = page.path && origin + page.path
  const meta = (attribute, name, value) =>
    `<meta data-mixtape-seo ${attribute}="${name}" content="${value}">`
  return [
    `<title data-mixtape-seo>${page.title}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'robots', canonical ? 'index, follow' : 'noindex, nofollow'),
    canonical && `<link data-mixtape-seo rel="canonical" href="${canonical}">`,
    canonical && meta('property', 'og:url', canonical),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Mixtape'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:image', artwork),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', artDescription),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', artwork),
    meta('name', 'twitter:image:alt', artDescription),
  ]
    .filter(Boolean)
    .join('\n')
}
