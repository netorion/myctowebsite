import copy from './content.json' with { type: 'json' }
export const site = 'https://victorsylva.vercel.app'
export const storyPath = (i: number) => '/stories/' + copy.stories[i].id + '/'
export function metadata(i: number) {
  const story = copy.stories[i]
  const title = story
    ? [story.name, story.title, copy.name].filter(Boolean).join(' | ')
    : copy.name + ' — ' + copy.role
  const description =
    story?.description ??
    copy.name +
      ', ' +
      copy.role +
      '. Explore how I build engineering teams and products across capital markets, healthcare, travel and payments.'
  const url = site + (story ? storyPath(i) : '/')
  const image = site + '/victor-sylva.jpg'
  const person = {
    '@type': 'Person',
    '@id': site + '/#victor',
    name: copy.name,
    jobTitle: 'Chief Technology Officer',
    url: site + '/',
    image,
    sameAs: [copy.linkedin],
    workLocation: { '@type': 'City', name: 'Dubai' },
  }
  const schema = {
    '@context': 'https://schema.org',
    '@id': url + (story ? '#article' : '#profile'),
    isPartOf: { '@type': 'WebSite', '@id': site + '/#website', url: site + '/', name: copy.name },
    url,
    description,
    inLanguage: 'en',
    ...(story
      ? { '@type': 'Article', headline: story.title, author: person, image, mainEntityOfPage: url }
      : { '@type': 'ProfilePage', name: title, mainEntity: person }),
  }
  return {
    title,
    url,
    schema,
    tags: {
      description,
      robots: 'index,follow,max-image-preview:large',
      'og:type': story ? 'article' : 'profile',
      'og:site_name': copy.name,
      'og:title': title,
      'og:url': url,
      'og:description': description,
      'og:image': image,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': 'Victor Sylva in a light grey suit',
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': image,
      'twitter:image:alt': 'Victor Sylva in a light grey suit',
    },
  }
}
