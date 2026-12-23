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
    if (parts.length !== 1 || !number(folder)) throw Error('文章应直接放在编号专题目录下 ' + file)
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
    const id = mode === 'questions' ? stem.match(/^P[01]$/)?.[0] : number(stem)
    if (!id || topic[mode].some(a => a.id === id)) throw Error('文章编号缺失或重复 ' + file)
    const name = raw.match(/^# (.+)/)?.[1]?.trim() || label(stem)
    const title = mode === 'questions' ? id + ' · ' + name : name
    const body = raw.replace(/^# .+\n?/,'').trim()
    if (!body && mode === 'questions') continue
    const url = key + '/' + mode + '/' + id
    topic[mode].push({id, title, url})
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
  const sections = outsideCode(body, s => s.replace(/^#### /gm,'\0')).split('\0')
  if (sections.shift().trim() || !sections.length) throw Error('请用四级标题分隔题目 ' + article.full)
  return sections.map(section => {
    const [heading,...lines] = section.trim().split('\n')
    const answer = lines.join('\n').trim()
    let linked = false
    outsideCode(answer, s => {
      linked ||= /\]\(\/[^)]+\/docs\/\d+\.md(?:#[^)]*)?\)/.test(s)
      return s
    })
    if (!linked)
      throw Error('缺少讲解链接 ' + article.full + ' ' + heading)
    return ['<section class="question">','','#### '+heading,'',
      '<details><summary>查看回答</summary>','',answer,'','</details>','</section>'].join('\n')
  }).join('\n\n')
}

fs.rmSync(out,{recursive:true,force:true})
write('index.md', '---\ntitle: 面试知识库\n---\n')
topics.sort((a,b) => compare(a.key,b.key))
topics.sort((a,b) => Number(b.key.startsWith('Java/')) - Number(a.key.startsWith('Java/')))
for (const topic of topics) {
  for (const mode of modes) if (topic[mode].length)
    write(topic.key+'/'+mode+'.md', '---\ntitle: '+JSON.stringify(topic.name)+'\n---\n')
}
for (const a of articles) {
  const body = outsideCode(a.body, s => s.replace(/\]\(<?([^)\n]+?\.md)(#[^)>]*)?>?\)/g, (match,file,hash='') => {
    if (/^https?:/.test(file)) return match
    const resolved = path.resolve(path.dirname(a.full), file)
    const target = articles.find(b => path.resolve(b.full) === resolved)
    if (!target && a.mode === 'questions') throw Error('讲解路径无效 ' + file)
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
