import { defineConfig } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import copy from './src/content.json' with { type: 'json' }
import { page } from './src/page.ts'
import { metadata, site, storyPath } from './src/metadata.ts'

const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

function staticStory(i: number) {
  const story = copy.stories[i]
  const body = story.body
    .map((p) => (p.startsWith('#') ? '<h2>' + escape(p.slice(2)) + '</h2>' : '<p>' + escape(p) + '</p>'))
    .join('')
  const portrait = ['lead', 'blue', 'bio'][i - 4]
  return `<main class="staticStory"><div class="bar"><a href="/#work">← All stories</a>${copy.cvUrl ? `<a href="${copy.cvUrl}" download>Download my CV</a>` : ''}<a href="/#contact">Get in touch</a></div>
 <article class="prose"><small>${escape(story.name || copy.name)}</small><h1>${escape(story.title)}</h1>
 ${portrait ? `<img src="/img/${portrait}941.webp" width="941" height="${portrait === 'bio' ? 1671 : 1672}" alt="Victor Sylva" fetchpriority="high">` : ''}${body}
 <a class="line" href="${storyPath((i + 1) % 7)}">Next story →</a></article></main>`
}

function render(template: string, i: number) {
  const { title, url, tags, schema } = metadata(i)
  if (i >= 0) template = template.replace(/<link\s+rel="preload"[^>]+as="image"[^>]*>/g, '')
  const head = `<title>${escape(title)}</title>
 <link rel="canonical" href="${url}">
 ${Object.entries(tags)
   .map(([k, v]) => `<meta ${k.startsWith('og:') ? 'property' : 'name'}="${k}" content="${escape(v)}">`)
   .join('\n')}
 <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`
  return template
    .replace('</head>', head + '\n</head>')
    .replace('<div id="app"></div>', () => `<div id="app">${i < 0 ? page() : staticStory(i)}</div>`)
}

export default defineConfig({
  plugins: [
    {
      name: 'portfolio-html',
      transformIndexHtml: {
        order: 'post',
        handler(html, ctx) {
          if (ctx.server)
            return render(
              html,
              copy.stories.findIndex((_, i) => storyPath(i) === ctx.originalUrl),
            )
          return html
        },
      },
      applyToEnvironment: (env) => env.name === 'client',
      async writeBundle(options) {
        const dir = options.dir!
        // The site shares a single small stylesheet. Include it in the first response
        // so that the portrait, navigation and story text can paint immediately.
        const template = readFileSync(dir + '/index.html', 'utf8').replace(
          /<link rel="stylesheet"[^>]+href="(\/assets\/[^"]+\.css)"[^>]*>/g,
          (_, filename) => '<style>' + readFileSync(dir + filename, 'utf8') + '</style>',
        )
        writeFileSync(dir + '/index.html', render(template, -1))
        const urls = [site + '/']
        copy.stories.forEach((_, i) => {
          const path = storyPath(i)
          mkdirSync(dir + path, { recursive: true })
          writeFileSync(dir + path + 'index.html', render(template, i))
          urls.push(site + path)
        })
        writeFileSync(
          dir + '/sitemap.xml',
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            urls.map((url) => '<url><loc>' + url + '</loc></url>').join('\n') +
            '</urlset>',
        )
        writeFileSync(
          dir + '/robots.txt',
          'User-agent: *\nAllow: /\nSitemap: ' + site + '/sitemap.xml\n',
        )
        await sharp('public/img/gray1200.webp')
          .resize(1200, 630, { position: 'north' })
          .jpeg({ quality: 90 })
          .toFile(dir + '/victor-sylva.jpg')
      },
    },
  ],
})
