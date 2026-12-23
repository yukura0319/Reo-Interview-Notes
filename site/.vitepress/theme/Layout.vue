<script setup>
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import Outline from './Outline.vue'
import { BookOpen, Search, Moon, Sun, Github, FolderClosed, ChevronRight, ChevronLeft, FileText, ArrowRight, X } from 'lucide-vue-next'

const { page, theme, isDark } = useData()
const modes = { docs: '知识讲解', questions: '面试题库' }
const groups = computed(() => {
  const result = new Map()
  for (const t of theme.value.topics) {
    if (!result.has(t.group)) result.set(t.group, [])
    result.get(t.group).push(t)
  }
  return Array.from(result)
})
const path = computed(() => page.value.relativePath.replace(/\.md$/, ''))
const topic = computed(() => theme.value.topics.find(t => path.value.startsWith(t.key+'/')))
const mode = computed(() => path.value.split('/')[2])
const list = computed(() => topic.value?.[mode.value] || [])
const article = computed(() => list.value.find(a => a.url === path.value))
const hasOutline = computed(() => article.value && mode.value === 'docs' && page.value.headers.length > 0)
const next = computed(() => list.value[list.value.indexOf(article.value)+1])
const link = url => withBase('/'+url+'.html')
function directory(t, preferred = 'docs') {
  const available = t[preferred]?.length ? preferred : t.docs.length ? 'docs' : 'questions'
  return link(t.key+'/'+available)
}
function switchTo(target) {
  if (!article.value) return topic.value[target].length ? directory(topic.value,target) : undefined
  const pair = topic.value[target].find(a => a.id === article.value.id)
  return pair && link(pair.url)
}
function stage(priority) {
  const n = Number(priority.slice(1))+1
  return '第'+('一二三四五六七八九十'[n-1] || n)+'阶段 · '+priority
}

const dialog = ref()
const query = ref('')
const index = ref([])
async function search() {
  query.value = ''
  dialog.value.showModal()
  if (!index.value.length) index.value = await (await fetch(withBase('/search.json'))).json()
}
const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return []
  const matches = a => (a.topic+' '+a.title).toLowerCase().includes(q)
  return index.value.filter(a => matches(a) || a.text.toLowerCase().includes(q))
    .sort((a,b) => Number(matches(b))-Number(matches(a)))
})
</script>

<template>
  <header>
    <div class="bar">
      <a class="brand" :href="withBase('/')"><BookOpen/>Interview Notes</a>
      <button aria-label="搜索" @click="search"><Search/></button>
      <button aria-label="切换主题" @click="isDark = !isDark"><Sun v-if="isDark"/><Moon v-else/></button>
      <a aria-label="GitHub" :href="theme.github" target="_blank" rel="noopener"><Github/></a>
    </div>
  </header>
  <dialog ref="dialog" aria-label="搜索" @click.self="dialog.close()">
    <div class="field"><Search/><input v-model="query" autofocus type="search" placeholder="搜索知识点、面试题..."><button aria-label="关闭" @click="dialog.close()"><X/></button></div>
    <a v-for="r in results" :key="r.url" :href="link(r.url)" @click="dialog.close()">
      <small>{{ r.topic }} / {{ modes[r.mode] }}</small>{{ r.title }}
    </a>
  </dialog>

  <main v-if="path === 'index'" class="home">
    <div class="muted">DEVELOPER KNOWLEDGE BASE</div>
    <h1>面试知识库</h1>
    <p class="muted">从理解原理，到独立输出。</p>
    <button class="field" @click="search"><Search/>搜索知识点、面试题...</button>
    <section v-for="[group, items] in groups" :key="group">
      <h2>{{ group }}</h2>
      <a v-for="t in items" :key="t.key" :href="directory(t)" class="row">
        <FolderClosed/>{{ t.name }}<ChevronRight/>
      </a>
    </section>
  </main>

  <div v-else-if="topic" class="shell" :class="{ reading: hasOutline }">
    <aside>
      <nav v-for="[group, items] in groups" :key="group">
        <strong>{{ group }}</strong>
        <a v-for="t in items" :key="t.key" :href="directory(t,mode)" :class="{active:t.key===topic.key}">{{ t.name }}</a>
      </nav>
    </aside>
    <main :key="path">
      <a class="back" :href="article ? directory(topic,mode) : withBase('/')"><ChevronLeft/>返回{{ article ? ' '+topic.name : '首页' }}</a>
      <p v-if="article" class="crumb muted">{{ topic.group }} / {{ topic.name }}</p>
      <h1>{{ article?.title || topic.name }}</h1>
      <nav class="tabs">
        <a v-for="(name,target) in modes" :key="target" :href="switchTo(target)"
          :aria-disabled="!switchTo(target)" :aria-current="target===mode ? 'page' : undefined">{{ name }}</a>
      </nav>
      <template v-if="!article">
        <template v-for="(item,i) in list" :key="item.url">
          <p v-if="item.priority && list[i-1]?.priority !== item.priority" class="phase muted">{{ stage(item.priority) }}</p>
          <a :href="link(item.url)" class="row entry"><FileText/><span>{{ item.id }} {{ item.title }}</span><ChevronRight/></a>
        </template>
      </template>
      <template v-else>
        <Content class="vp-doc" />
        <a v-if="mode==='docs' && switchTo('questions')" class="related" :href="switchTo('questions')">对应面试题库<ArrowRight/></a>
        <a v-if="next" class="next" :href="link(next.url)">
          <span class="muted">下一篇<ArrowRight/></span>{{ next.id }} {{ next.title }}
        </a>
      </template>
    </main>
    <Outline v-if="hasOutline" :key="path" :headers="page.headers" />
  </div>
  <main v-else class="home"><a :href="withBase('/')">返回首页</a><h1>404</h1></main>
</template>
