import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Fills the <!--seo--> and <!--crawl--> markers in index.html from
// src/data/content.js, the same file the pages render from, and writes one HTML file
// per project route. Crawlers, link previews and visitors without JavaScript get the
// real content of each address; React replaces it on mount.
async function content() {
  const file = fileURLToPath(new URL('./src/data/content.js', import.meta.url))
  return import(`${file.startsWith('/') ? 'file://' : 'file:///'}${file.replace(/\\/g, '/')}?v=${Date.now()}`)
}

function render(html, c, p) {
  const { SITE, TITLE, DESCRIPTION, HEADLINE, WORK, METRICS_AS_OF, JOURNEY, SKILLS } = c
  const title = p ? `${p.name} | ${SITE.name}` : TITLE
  const description = p ? `${p.line} ${p.summary}` : DESCRIPTION
  const url = p ? `${SITE.url}/work/${p.slug}` : `${SITE.url}/`
  const image = `${SITE.url}/og/${p ? p.slug : 'home'}.jpg`

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.name,
    url: `${SITE.url}/`,
    image: `${SITE.url}/me.jpg`,
    jobTitle: 'Software engineer',
    description: DESCRIPTION,
    email: SITE.email,
    address: { '@type': 'PostalAddress', addressRegion: 'Al-Qassim', addressCountry: 'SA' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Qassim University' },
    knowsAbout: ['React', 'Node.js', 'PostgreSQL', 'TypeScript', 'React Native', 'Python', 'Computer vision', 'Search engine optimisation'],
    sameAs: [SITE.github, SITE.linkedin, SITE.instagram],
  }
  const second = p
    ? { '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.name, description: p.summary, url, author: { '@type': 'Person', name: SITE.name, url: `${SITE.url}/` } }
    : { '@context': 'https://schema.org', '@type': 'WebSite', name: `${SITE.name} - Portfolio`, url, inLanguage: 'en' }

  const seo = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="author" content="${esc(SITE.name)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(SITE.name)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(p ? `${p.name}, by ${SITE.name}` : `${SITE.name}, software engineer`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<script type="application/ld+json">${JSON.stringify(person)}</script>`,
    `<script type="application/ld+json">${JSON.stringify(second)}</script>`,
  ].join('\n    ')

  const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`
  const full = (w) => `<p>${esc(w.line)} ${esc(w.summary)}</p>
<p>${esc(w.role)}. ${esc(w.period)}. ${esc(w.status)}.${w.privateNote ? ` ${esc(w.privateNote)}` : ''}</p>
${list(w.stats.map((s) => esc(`${s.value} ${s.label} (${s.source})`)))}
${w.decisions.map((d) => `<h3>${esc(d.title)}</h3><p>${esc(d.text)}</p>`).join('')}
${w.broke ? `<h3>${esc(w.broke.title)}</h3><p>${esc(w.broke.text)} ${esc(w.broke.source)}</p>` : ''}
${(w.sites || []).map((s) => `<h3><a href="${esc(s.href)}">${esc(s.name)}</a></h3><p>${esc(s.kind)}. ${esc(s.lines.join('. '))}.</p>`).join('')}
<p>${esc(w.stack.join(', '))}</p>${w.href ? `<p><a href="${esc(w.href)}">${esc(w.hrefLabel)}</a></p>` : ''}`

  const crawl = p
    ? `<div class="crawl">
<h1>${esc(p.name)}</h1>
${full(p)}
<p><a href="/">${esc(SITE.name)}, software engineer</a></p>
</div>`
    : `<div class="crawl">
<h1>${esc(SITE.name)}</h1>
<p>${esc(HEADLINE)} ${esc(DESCRIPTION)}</p>
<h2>Work (numbers as of ${esc(METRICS_AS_OF)})</h2>
${WORK.map((w) => `<article><h3><a href="/work/${w.slug}">${esc(w.name)}</a></h3><p>${esc(w.line)} ${esc(w.summary)}</p>${list(w.stats.map((s) => esc(`${s.value} ${s.label}`)))}</article>`).join('\n')}
<h2>Journey</h2>
${list(JOURNEY.map((j) => `<strong>${esc(j.date)}: ${esc(j.title)}</strong>. ${esc(j.text)}`))}
<h2>Skills</h2>
${list(SKILLS.map(([k, v]) => `${esc(k)}: ${esc(v)}`))}
<h2>Contact</h2>
<p><a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>, <a href="${esc(SITE.github)}">GitHub</a>, <a href="${esc(SITE.linkedin)}">LinkedIn</a></p>
</div>`

  return html.replace('<!--seo-->', () => seo).replace('<!--crawl-->', () => crawl)
}

function siteHtml() {
  let building = false
  return {
    name: 'site-html',
    configResolved(config) {
      building = config.command === 'build'
    },
    async transformIndexHtml(html, ctx) {
      if (building) return html // filled in generateBundle, once per route
      const c = await content()
      const slug = /^\/work\/([\w-]+)/.exec(ctx.originalUrl || '')?.[1]
      return render(html, c, c.WORK.find((p) => p.slug === slug))
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const c = await content()
        const page = bundle['index.html']
        const shell = String(page.source)
        if (!shell.includes('<!--seo-->') || !shell.includes('<!--crawl-->')) this.error('index.html lost its seo or crawl marker')
        // Only the home page shows the portrait, so only it preloads the portrait.
        const bare = shell.replace(/\s*<!--home-->[\s\S]*?<!--\/home-->/, '')
        for (const p of c.WORK) this.emitFile({ type: 'asset', fileName: `work/${p.slug}/index.html`, source: render(bare, c, p) })
        const today = new Date().toISOString().slice(0, 10)
        const urls = ['/', ...c.WORK.map((p) => `/work/${p.slug}`)]
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${c.SITE.url}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`,
        })
        page.source = render(shell, c)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteHtml()],
  build: {
    // Better chunk splitting for caching
    rollupOptions: {
      output: {
        // React changes rarely, so it is cached apart from the site's own code.
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-dom/client', 'react-router-dom'],
        },
      },
    },
    // Compress assets
    assetsInlineLimit: 4096,
    cssCodeSplit: true,
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
})
