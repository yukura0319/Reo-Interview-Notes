import fs from 'node:fs'
import path from 'node:path'

const out = 'site/content'
const source = process.env.NOTES_SOURCE || '.agents'
const groups = { Java: 'Java 后端', Agent: 'AI Agent' }
const modes = ['docs', 'questions']
const topics = []
const articles = []
const search = []
const number = name => name.match(/^\d+/)?.[0]
const label = name => name.replace(/^\d+[-. ]*/, '')
const compare = (a,b) => a.localeCompare(b, 'zh-CN', { numeric: true })
const write = (file, text) => {
  fs.mkdirSync(path.dirname(out + '/' + file), {recursive:true})
  fs.writeFileSync(out + '/' + file, text)
}

for (const mode of modes) {
  const root = path.join(source, mode)
  if (!fs.existsSync(root)) continue
  const files = fs.readdirSync(root, {recursive:true}).filter(f => f.endsWith('.md')).sort(compare)
  for (const file of files) {
    const [group, folder, ...parts] = file.split(path.sep)
    if (!parts.length || !number(folder)) throw Error('需要编号专题目录 ' + file)
    const key = group + '/' + number(folder)
    let topic = topics.find(t => t.key === key)
    if (!topic) {
      topic = {key, group: groups[group] || group, name: label(folder), docs:[], questions:[]}
      topics.push(topic)
    }
    const full = path.join(root, file)
    const raw = fs.readFileSync(full,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
    if (!raw) continue
    const stem = path.basename(file,'.md')
    const id = number(stem)
    if (!id || topic[mode].some(a => a.id === id)) throw Error('文章编号缺失或重复 ' + file)
    const title = raw.match(/^# (.+)/)?.[1]?.trim() || label(stem)
    const body = raw.replace(/^# .+\n?/,'').trim()
    if (!body && mode === 'questions') continue
    const priority = mode === 'docs' ? parts.find(p => /^p\d+$/i.test(p))?.toUpperCase() : undefined
    const url = key + '/' + mode + '/' + id
    topic[mode].push({id, title, url, priority})
    articles.push({topic, mode, id, title, url, body, stem, full})
    search.push({url, title, topic:topic.name, mode, text:body})
  }
}

// Preserve fenced examples when resolving links and splitting question headings.
function outsideCode(md, transform) {
  return md.split(/(^\x60{3,}[^\n]*\n[\s\S]*?^\x60{3,}\s*$)/gm)
    .map((part,i) => i%2 ? part : transform(part)).join('')
}

function questions(article, body) {
  const sections = outsideCode(body, s => s.replace(/^## /gm,'\0')).split('\0')
  const intro = sections.shift().trim()
  if (!sections.length) sections.push(article.title + '\n' + intro)
  else if (intro) throw Error('题目前有未归属的内容 ' + article.full)
  return sections.map((section,i) => {
    const [heading,...lines] = section.trim().split('\n')
    const explicit = heading.match(/^([\w-]+-\d+-\d+)(?:\s+|[：:]\s*)/)
    const code = explicit?.[1] || [article.topic.name.toUpperCase(),article.id,String(i+1).padStart(2,'0')].join('-')
    const prompt = heading.slice(explicit?.[0].length || 0).replace(/^\d+[、.]\s*/, '') || article.title
    const answer = lines.join('\n').trim().replace(/^(?:###\s*)?(?:\*\*)?核心得分点(?:\*\*)?[：:]?\s*/, '')
    return ['<section class="question">','',code,'','**'+prompt+'**','',
      '<details><summary>核心得分点</summary>','',answer,'','</details>','</section>'].join('\n')
  }).join('\n\n')
}

fs.rmSync(out,{recursive:true,force:true})
write('index.md', '---\ntitle: 面试知识库\n---\n')
topics.sort((a,b) => compare(a.key,b.key))
topics.sort((a,b) => Number(b.key.startsWith('Java/')) - Number(a.key.startsWith('Java/')))
for (const topic of topics) {
  topic.docs.sort((a,b) => compare(a.priority || '', b.priority || '') || compare(a.id,b.id))
  for (const mode of modes) if (topic[mode].length)
    write(topic.key+'/'+mode+'.md', '---\ntitle: '+JSON.stringify(topic.name)+'\n---\n')
}
for (const a of articles) {
  const body = outsideCode(a.body, s => s.replace(/\]\(<?([^)\n]+?\.md)(#[^)>]*)?>?\)/g, (match,file,hash='') => {
    if (/^https?:/.test(file)) return match
    const resolved = path.resolve(path.dirname(a.full), file)
    const target = articles.find(b => path.resolve(b.full) === resolved)
      || articles.find(b => b.mode === 'docs' && label(b.stem) === label(path.basename(file,'.md')))
    return target ? '](/'+target.url+'.md'+hash+')' : match
  }).replace(/\]\((?:\.\/)?(images\/[^)]+)\)/g, (_,file) => {
    // Use the same public asset for the inline image and its full-size link.
    if (file.includes('..')) throw Error('图片路径无效 ' + file)
    const dest = path.posix.dirname(a.url)+'/'+a.id+'/'+file
    fs.mkdirSync(path.dirname(out+'/public/'+dest),{recursive:true})
    fs.copyFileSync(path.join(path.dirname(a.full), file), out+'/public/'+dest)
    return '](/'+dest+')'
  }))
  write(a.url+'.md','---\ntitle: '+JSON.stringify(a.title)+'\n---\n\n'+
    (a.mode === 'questions' ? questions(a,body) : body))
}
write('topics.json',JSON.stringify(topics.filter(t => t.docs.length || t.questions.length)))
write('public/search.json',JSON.stringify(search))
console.log(articles.length+' 篇 Markdown')
