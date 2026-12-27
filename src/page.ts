import copy from './content.json' with { type: 'json' }
import { storyPath } from './metadata.ts'
const { stories } = copy
export const num = (i: number) => '0' + (i + 1)
const icon = (d: string) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${d}"/></svg>`
const jump = icon('M5 19 19 5M5 5H19V19')
const down = icon('M12 2v20m-8-8 8 8 8-8')
const close = icon('M4 4 20 20M20 4 4 20')
const mode = `<button class="mode">${icon('M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14')}<span>Read without motion</span></button>`
const sound = `<button class="sound" title="Sound off" aria-pressed="false"><i aria-hidden="true"></i><span>Sound off</span></button>`
const cv = copy.cvUrl
  ? `<a class="pill cv" href="${copy.cvUrl}" download type="application/pdf" aria-label="Download my CV (PDF)"><span><span>Download my </span>CV</span>${icon('M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5')}</a>`
  : ''
const studio = (alt: string) =>
  `<picture><source type="image/avif" srcset="/img/studio832.avif 832w, /img/studio941.avif 941w" sizes="(max-width:760px) 115vw, (max-aspect-ratio:93/100) 115vw, (max-aspect-ratio:13/10) 85vw, 67vw"><img fetchpriority="high" width="941" height="1672" src="/img/studio941.webp" alt="${alt}"></picture>`
const photo = (name: string, alt: string) => {
  const mid = name === 'lead' || name === 'bio' ? `/img/${name}768.webp 768w, ` : ''
  return `<img loading="lazy" decoding="async" width="941" height="${name === 'bio' ? 1671 : 1672}" src="/img/${name}941.webp" srcset="/img/${name}480.webp 480w, ${mid}/img/${name}941.webp 941w" sizes="(max-width:760px) 100vw, 55vw" alt="${alt}">`
}
const blue = photo('blue', 'Victor Sylva in a navy blue suit and tie')
const chair = photo('lead', 'Victor seated in a black leather armchair')
const bio = photo('bio', 'Monochrome portrait of Victor looking into the distance')
const links = `<div class="links"><a class="pill hot" href="${copy.email}">Email Victor ${jump}</a><a class="pill" href="${copy.linkedin}" target="_blank" rel="noopener">Connect on LinkedIn ${jump}</a></div>`
const link = (i: number, label = stories[i].title) =>
  `<a class="line" href="${storyPath(i)}">${label}${jump}</a>`
const groups: Record<number, string> = { 0: 'Selected work', 4: 'How I lead', 6: 'About' }
const chapters = ['Standards', 'Mentoring', 'Disagreeing with the CEO']
const plan = stories[5].body
  .filter((p) => p.startsWith('#'))
  .map((p) => p.slice(2).split(/ +(?=    |[A-Z][a-z]+ )/))
function experience(i: number) {
  return [
    `<div class="split"></div><input class="compare" type="range" aria-label="Reveal the publishing machinery" value="59"><div class="captions"><span>What visitors saw</span><span>What editors had to manage</span></div>`,
    `<div class="inside"><strong id="chat">In-app chat</strong><button class="pill" id="demo">After the demo ${jump}</button></div>`,
    `<div class="route"><output>AED 3 million+ in annual bookings</output><input type="range" aria-label="From internal platform to subscriptions" value="0"><div class="captions"><span>Internal platform</span><span>Subscription product</span></div></div>`,
    `<div class="inside"><span>Failed transaction response time</span><strong id="time">Several hours</strong><button class="pill" id="pull">Pull receipt ${down}</button></div>`,
    `<div class="frames">${chair}${chair}</div><div class="chapters">${chapters.map((label, j) => `<button data-target="5-${[1, 7, 10][j]}">${label} ↓</button>`).join('')}</div>`,
    `<div class="dial"><div class="planPortrait">${blue}<button class="wheel" aria-label="Next phase of my 90-day plan" title="Click or drag to change phase"><i></i></button></div><div class="phases"><div class="phaseTabs" role="group" aria-label="Choose a phase">${plan.map((_, j) => `<button data-day="${j}">${['Days 1–30', 'Days 31–60', 'Days 61–90', 'By day 90'][j]}</button>`).join('')}</div><h2></h2><p class="phaseCopy" aria-live="polite"></p><button id="readPhase">Read this phase ↓</button></div></div>`,
    `<div class="memory">${bio}<span>My first website</span></div>`,
  ][i]
}
export function page() {
  return `
<header><a class="logo" href="#top" aria-label="Victor Sylva, home"><img src="/vs.svg" width="68" height="40" alt=""></a>
<div id="switch">${mode}</div>
<nav><button id="index" aria-label="Index" aria-haspopup="dialog">${icon('M1 9h22M1 15h22')}<span>Index</span></button>${sound}${cv}<a href="#contact" class="pill">Get in touch ${jump}</a></nav></header>
<main>
<div id="top"><div class="pin">
<section class="hero">
<div class="portrait">${studio('Victor Sylva in a black suit in the studio')}</div>
<h1 aria-label="${copy.name}">${copy.name
    .split(' ')
    .map((n) => `<span>${n} </span>`)
    .join('')}</h1>
<div class="portrait matte" aria-hidden="true">${studio('')}</div>
<div class="intro"><h2>${copy.role}</h2><p>${copy.intro}</p><div class="actions"><a href="#work" class="pill hot">Explore my work ${down}</a>${mode}</div></div>
<div class="tag"><b></b>07 &nbsp;/&nbsp; 07 <em>My first website</em></div>
</section>
<div class="quote"><p>My first website took up about <em>seven diskettes.</em></p><a href="${storyPath(6)}">Who built this? ${jump}</a></div>
<section class="archive" id="work" aria-label="Work archive" tabindex="-1">
<div class="object">
<div class="tools"><button id="inspect">${icon('M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M15 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0m-1 4 4 4')}Inspect</button><span class="count" aria-live="polite"></span></div>
<div id="drag" role="group" aria-label="Diskettes, swipe to select or use left and right keys" tabindex="0"></div>
<div class="controls"><small>Drag to explore · Select to open</small><div><button class="circle" id="prev" aria-label="Previous disk">${icon('M21 12H3m8-8-8 8 8 8')}</button><button id="open" class="pill hot">Open story ${jump}</button><button id="next" class="circle" aria-label="Next disk">${icon('M3 12h18m-8-8 8 8-8 8')}</button></div></div>
</div>
<div class="list">${stories.map((s, i) => `${groups[i] ? `<h2>${groups[i]}</h2>` : ''}<div class="row"><button data-select="${i}" aria-label="Select disk ${num(i)}">${num(i)}</button><a href="${storyPath(i)}"><span>${s.name ? `<strong>${s.name}</strong><small>${s.title}</small>` : `<strong>${s.title}</strong>`}</span>${jump}</a></div>`).join('')}</div>
</section>
<div id="layer"><picture><source media="(max-width:760px),(max-aspect-ratio:93/100)" srcset="/disk-phone.webp"><img class="still" srcset="/disk700.webp 700w, /disk.webp 1095w" sizes="47vw" width="1095" height="1095" alt="" src="/disk.webp"></picture><canvas aria-hidden="true"></canvas></div>
<div class="inspectUI"><button class="pill" id="exit">${close} Return</button><div><button class="pill" id="flip">Turn over ↻</button><button class="pill" id="light">After dark</button></div><small>Drag to rotate · Arrow keys to turn</small></div>
</div></div>
<section id="lead" class="spread"><figure>${chair}</figure><div><h2>How I lead</h2>${copy.lead.map((p) => `<p>${p}</p>`).join('')}${link(4)}${link(5)}</div></section>
<section id="about" class="spread"><figure>${bio}</figure><div><h2>About me</h2><p>${copy.about}</p>${link(6, copy.bioLink)}</div></section>
<section id="role"><h2>${copy.seeking}</h2><div>${copy.goals.map((p) => `<p>${p}</p>`).join('')}${copy.cvUrl ? `<a class="line" href="${copy.cvUrl}" download>Download my CV ${down}</a>` : ''}<a class="line" href="#contact">Get in touch ${down}</a></div></section>
<footer id="contact">${photo('hall', 'Victor in a pinstripe suit in a warmly lit hallway')}<div><h2>Get in touch</h2><p>${copy.contact}</p>${links}</div>
<div class="end"><a href="#top">Back to top ↑</a><div class="disks">${stories.map((_, i) => `<i style="--i:${i}"></i>`).join('')}</div></div></footer>
</main>`
}
export function dialogs() {
  return `
<dialog id="menu"><div class="bar"><img src="/vs.svg" width="68" height="40" alt="Victor Sylva"><button class="close">Close ${close}</button></div><div class="contents">
<div>${[
    ['work', 'Selected work'],
    ['lead', 'How I lead'],
    ['about', 'About'],
    ['role', copy.seeking],
    ['contact', 'Get in touch'],
  ]
    .map(([key, label]) => `<a href="#${key}">${label}${jump}</a>`)
    .join('')}</div>
<div><small>Seven diskettes</small>${stories.map((s, i) => link(i, s.name || s.title)).join('')}</div></div>${mode}</dialog>
<dialog id="reader" aria-label="Story"><div class="bar"><button class="close">${close} Close</button>${mode}${cv}<a href="/#contact">Get in touch ${jump}</a></div>
${stories
  .map(
    (
      s,
      i,
    ) => `<article hidden><div class="headline"><small>${num(i)} &nbsp;/&nbsp; 07 &nbsp; — &nbsp; ${s.name || (i === 6 ? 'About' : 'How I lead')}</small><h1>${s.title}</h1></div>
<div class="scene scene${i}"><div class="mount"></div>${experience(i)}</div>
<div class="prose">${s.body.map((p, j) => `${i === 6 && j === 9 ? photo('casual', 'Victor in a white shirt, seated on a stool') : ''}${i === 6 && j === 0 ? `<div class="printPhoto">${bio}</div>` : ''}${i === 5 && j === 0 ? `<div class="printPhoto">${blue}</div>` : ''}${i === 4 && j === 0 ? `<div class="printPhoto">${chair}</div>` : ''}${p.startsWith('#') ? `<h2 id="p${i + 1}-${j}">${p.slice(2)}</h2>` : `<p id="p${i + 1}-${j}">${p}</p>`}`).join('')}${i === 6 ? links : ''}</div>
<div class="after"><a href="${storyPath((i + 1) % 7)}"><small>Next story / ${num((i + 1) % 7)}</small>${stories[(i + 1) % 7].title} ↗</a><button class="close">Close ${close}</button></div></article>`,
  )
  .join('')}</dialog>`
}
