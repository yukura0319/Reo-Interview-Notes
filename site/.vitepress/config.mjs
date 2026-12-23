import { defineConfig } from 'vitepress'
import topics from '../content/topics.json' with { type: 'json' }

const repository = process.env.GITHUB_REPOSITORY || 'yukura0319/Reo-Interview-Notes'
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#688f87" stroke-width="2" stroke-linejoin="round"><path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15"/></svg>'
export default defineConfig({
  head: [['link', { rel: 'icon', href: 'data:image/svg+xml,' + encodeURIComponent(icon) }]],
  lang: 'zh-CN',
  title: 'Interview Notes',
  base: '/' + repository.split('/')[1] + '/',
  srcDir: 'content',
  scrollOffset: 24,
  appearance: { initialValue: 'light' },
  themeConfig: { topics, github: 'https://github.com/'+repository },
  markdown: {
    headers: true,
    image: { lazyLoading: true },
    // Keep links to numbered headings compatible with the original GitHub notes.
    anchor: { slugify: text => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-') },
    languageAlias: { redis: 'shell' }
  }
})
