'use strict'
const $ = id => document.getElementById(id)
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const released = movies.filter(m => !m.upcoming)
const watched = new Set()
let story = stories[0]
let library = false
let collection = null
let database
let lang = 'en'
const languageKey = 'dc-animated-atlas.language'
const plural = new Intl.PluralRules('ru')
const t = text => lang === 'ru' ? ru[text] ?? text : text
const titleOf = movie => lang === 'ru' ? ruTitles[movie.id] : movie.title

// Keep references to the original text so changing languages preserves controls and focus.
const fixedText = []
for (const el of document.querySelectorAll('title, meta[name=description], header *, nav, nav *, main *, dialog, dialog *')) {
  for (const node of [...el.childNodes, ...el.attributes]) {
    const text = node.nodeValue?.trim()
    if (text && Object.hasOwn(ru, text)) fixedText.push({ node, text })
  }
}

function setLanguage(next) {
  lang = next
  document.documentElement.lang = lang
  for (const { node, text } of fixedText) node.nodeValue = t(text)
  for (const option of $('language').children) option.setAttribute('aria-pressed', option.lang === lang)
  for (const option of $('decade').options) {
    if (option.value) option.textContent = option.value + (lang === 'ru' ? '-е' : 's')
  }
  if (!$('notice').hidden) storageError()
  const scroll = $('library').scrollTop
  const camera = $('world').childElementCount && transform()
  render()
  if (library) $('library').scrollTop = scroll
  else if (camera) go(camera.x, camera.y, camera.k, false)
}

for (const button of $('language').children) {
  button.onclick = () => {
    if (lang === button.lang) return
    setLanguage(button.lang)
    try { localStorage.setItem(languageKey, lang) } catch { /* Still switch for this tab. */ }
  }
}

function storageError() {
  $('notice').textContent = t('Could not save progress. Allow site storage and reload to try again.')
  $('notice').hidden = false
}

// Only update the watched count once the write has committed.
function toggle(id) {
  if (!database || byId.get(id).upcoming) return
  const mark = !watched.has(id)
  try {
    const tx = database.transaction('watched', 'readwrite')
    const store = tx.objectStore('watched')
    if (mark) store.put(true, id)
    else store.delete(id)
    tx.onabort = storageError
    tx.oncomplete = () => {
      if (mark) watched.add(id)
      else watched.delete(id)
      $('notice').hidden = true
      updateProgress()
    }
  } catch { storageError() }
}

function openProgress() {
  try {
    const request = indexedDB.open('dc-animated-atlas', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('watched')
    request.onerror = storageError
    request.onsuccess = () => {
      const db = request.result
      const keys = db.transaction('watched').objectStore('watched').getAllKeys()
      keys.onerror = storageError
      keys.onsuccess = () => {
        database = db
        for (const id of keys.result) if (byId.has(id) && !byId.get(id).upcoming) watched.add(id)
        updateProgress()
      }
    }
  } catch { storageError() }
}

function art(m, lazy = false) {
  return `<img alt="" class="art" src="assets/art/${m.id}.webp" draggable="false"
    style="object-position: center ${m.focus}%" ${lazy ? 'loading="lazy"' : ''}>`
}

function meta(m) {
  if (!m.year) return `<span class="meta">${t('Release date TBA')}</span>`
  const time = m.upcoming ? t('Upcoming') :
    (m.minutes >= 60 ? Math.floor(m.minutes / 60) + (lang === 'ru' ? ' ч ' : 'h ') : '') +
    (m.minutes % 60 ? m.minutes % 60 + (lang === 'ru' ? ' мин' : 'm') : '')
  return `<span class="meta">${m.year} <b>•</b> ${time}</span>`
}

function card(m) {
  const title = titleOf(m)
  const image = art(m, library)
  const label = m.upcoming ? t(m.year ? 'Upcoming' : 'Announced') : !library && m.number ? String(m.number).padStart(2, '0') : ''
  return `<article class="card" data-id="${m.id}" style="${library ? '' : `left:${m.x * dx}px; top:${m.y * dy}px`}">
    <button class="cardMain" data-open="${m.id}" title="${title}">
      ${m.short ? `<span class="shortArt">${image}<span>${t('Short film')}</span></span>` : image}
      ${label ? `<span class="number">${label}</span>` : ''}
      <span class="cardText"><strong class="${title.length > (lang === 'ru' ? 36 : 44) ? 'long' : ''}">${title}</strong>${meta(m)}</span>
    </button>
    ${m.upcoming ? '' : `<button class="toggle" data-toggle="${m.id}">${icon('check')}</button>`}
  </article>`
}

const isWatched = m => watched.has(m.id)
const filters = [$('status'), $('format'), $('decade')]
const activeFilters = () => filters.filter(field => field.value).length
const matches = m => {
  const status = m.upcoming ? 'upcoming' : isWatched(m) ? 'watched' : 'unwatched'
  return (!$('status').value || $('status').value === status)
    && (!$('format').value || $('format').value === (m.short ? 'short' : 'feature'))
    && (!$('decade').value || Math.floor(m.year / 10) * 10 === +$('decade').value)
}
const selected = () => library ? collection : story
const currentMovies = () => selected()?.movies ?? movies
const countText = n => lang === 'ru'
  ? `${n} ${({ one: 'фильм', few: 'фильма', many: 'фильмов' })[plural.select(n)]}`
  : `${n} movie${n === 1 ? '' : 's'}`
const years = list => {
  const values = list.map(m => m.year).filter(Boolean)
  if (!values.length) return ''
  const first = Math.min(...values), last = Math.max(...values)
  return first === last ? first : `${first} – ${last}`
}

function updateProgress() {
  const watchedView = library && $('status').value === 'watched'
  $('progress').setAttribute('aria-pressed', watchedView)
  $('libraryTab').setAttribute('aria-pressed', library && !watchedView)
  $('count').textContent = `${watched.size} / ${released.length}`
  document.querySelector('.ring').style.setProperty('--p', watched.size * 100 / released.length + '%')
  const list = currentMovies()
  const matching = list.filter(matches)
  const filtered = activeFilters()
  $('filterButton').classList.toggle('active', filtered > 0)
  $('filterButton').querySelector('span').textContent = t('Filters') + (filtered ? ' (' + filtered + ')' : '')
  $('empty').hidden = matching.length > 0
  const total = matching.filter(isWatched).length
  const range = years(matching)
  $('subtitle').innerHTML = [range && `<span class="years">${range}</span>`, countText(matching.length),
    lang === 'ru' ? `просмотрено ${total}` : `${total} watched`].filter(Boolean).join(' <i></i> ')
  $('universes').innerHTML = (library ? [null, ...stories] : stories).map(group => {
    const items = group?.movies ?? movies
    const active = selected() === group
    return `<button data-group="${stories.indexOf(group)}" aria-current="${active}">
      ${t(group?.name ?? 'All movies')} <span>${items.filter(isWatched).length} / ${items.filter(m => !m.upcoming).length}</span>${active ? icon('check') : ''}
    </button>`
  }).join('')
  const next = !library && story.order && matching.find(m => !isWatched(m) && !m.upcoming)
  document.querySelector('.start')?.remove()
  for (const el of document.querySelectorAll('.card')) {
    const m = byId.get(+el.dataset.id)
    el.hidden = library && !matches(m)
    el.classList.toggle('dim', !matches(m))
    el.classList.toggle('watched', isWatched(m))
    el.classList.toggle('next', m === next)
    if (m === next) {
      const start = m === list[0]
      el.insertAdjacentHTML('beforeend', `<span class="start${start ? '' : ' following'}">${icon('play')}${t(start ? 'Start here' : 'Up next')}</span>`)
    }
  }
  for (const el of document.querySelectorAll('[data-toggle]')) {
    const m = byId.get(+el.dataset.toggle)
    const label = t(isWatched(m) ? 'Mark unwatched' : 'Mark watched')
    el.setAttribute('aria-pressed', isWatched(m))
    el.setAttribute('aria-label', label + ' — ' + titleOf(m))
    el.disabled = !database
    el.title = label
    if (el.id === 'detailToggle') el.innerHTML = icon('check') + t(isWatched(m) ? 'Watched' : 'Mark watched')
  }
  if (!library) {
    for (const g of document.querySelectorAll('#edges g')) {
      g.classList.toggle('dim', !matches(byId.get(+g.dataset.end)))
    }
    for (const box of document.querySelectorAll('[data-dot]')) {
      const m = byId.get(+box.dataset.dot)
      box.setAttribute('fill', isWatched(m) ? '#45ddae' : matches(m) ? '#7786a1' : '#30394a')
    }
  }
}

function render() {
  document.body.classList.toggle('library', library)
  $('mapTab').setAttribute('aria-pressed', !library)
  $('universe').querySelector('span').textContent = t(selected()?.name ?? 'All movies')
  $('sortLabel').hidden = !library
  $('library').hidden = !library
  $('map').hidden = library
  closeMenus()
  if (library) {
    $('world').replaceChildren()
    const sort = $('sort').value
    const list = [...currentMovies()].sort((a, b) => sort === 'title' ? titleOf(a).localeCompare(titleOf(b), lang)
      : Number(!a.year) - Number(!b.year) || (sort === 'new' ? -1 : 1) * (a.year - b.year || a.id - b.id))
    $('library').innerHTML = list.map(card).join('')
    $('library').scrollTop = 0
  } else {
    $('library').replaceChildren()
    drawMap()
  }
  updateProgress()
  if (!library) resetView(false, false)
}

// The map moves as one surface. Coordinates never depend on watch status.
const w = 224, h = 182, dx = 284, dy = 250
const palette = ['#438dff', '#a47afb', '#31cfb0', '#ffac50']
const viewport = d3.select('#viewport')
const zoom = d3.zoom().scaleExtent([0.05, 2.2]).clickDistance(5)
  .on('zoom', ({ transform: t }) => {
    $('world').style.transform = `translate(${t.x}px,${t.y}px) scale(${t.k})`
    const pitch = t.k * 24 * (t.k < 0.5 ? 2 : 1)
    $('viewport').style.backgroundSize = `${pitch}px ${pitch}px, cover`
    $('viewport').style.backgroundPosition = `${t.x}px ${t.y}px, center`
    $('scale').textContent = Math.round(t.k * 100) + '%'
    $('zoomIn').disabled = t.k >= 2.2
    $('zoomOut').disabled = t.k <= zoom.scaleExtent()[0]
    d3.select('#window').attr('x', -t.x / t.k).attr('y', -t.y / t.k)
      .attr('width', $('viewport').clientWidth / t.k).attr('height', $('viewport').clientHeight / t.k)
  })
viewport.call(zoom).on('dblclick.zoom', null)
const transform = () => d3.zoomTransform($('viewport'))
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const motion = () => reduceMotion.matches ? viewport.interrupt() : viewport.interrupt().transition().duration(370)
let graphWidth, graphHeight, layout

function go(x, y, k, animate = true) {
  const t = d3.zoomIdentity.translate(x, y).scale(k)
  const bounds = [[0, 0], [$('viewport').clientWidth, $('viewport').clientHeight]]
  const limited = zoom.constrain()(t, bounds, zoom.translateExtent())
  const view = animate ? motion() : viewport.interrupt()
  view.call(zoom.transform, limited)
}

function mapFrame() {
  const rect = $('viewport').getBoundingClientRect()
  const top = Math.max(0, $('subtitle').getBoundingClientRect().bottom - rect.top)
  const controls = document.querySelector('.zoom').getBoundingClientRect()
  const bottom = controls.left >= rect.right ? rect.height : Math.min(rect.height, controls.top - rect.top)
  return { width: rect.width, height: rect.height, top, bottom }
}

function resetView(fit = false, animate = true) {
  layout = mapFrame()
  const { width, height, top: heading, bottom } = layout
  zoom.translateExtent([[-width / 2, -height / 2], [graphWidth + width / 2, graphHeight + height / 2]])
  const side = Math.min(64, width * .045)
  const roots = story.movies.filter(m => !m.y)
  const centeredRoot = roots.length === 1 && roots[0].x * 2 === story.columns.length - 1
  const top = centeredRoot && heading ? 53 : heading + (story.order ? Math.min(40, height * .18) : 12)
  const room = Math.max(0, bottom - top - 10)
  const inset = $('mini').clientWidth ? $('mini').clientWidth + side : side
  const visibleHeight = fit ? graphHeight : Math.min(graphHeight, 2 * dy + h)
  const phoneScale = Math.max(.8, Math.min(.95, room / (dy + h)))
  const minScale = width < 600 && height > 300 ? phoneScale : Math.min(.7, room / h)
  const k = Math.max(zoom.scaleExtent()[0], fit ? 0 : minScale, Math.min(fit ? 1 : 1.15,
    (width - 2 * inset) / graphWidth, room / visibleHeight))
  const x = graphWidth * k <= width - 2 * side || centeredRoot
    ? (width - graphWidth * k) / 2 : side
  const y = top + Math.max(0, room - graphHeight * k) / 2
  go(x, y, k, animate)
}

function center(x, y, k = transform().k, animate = true) {
  function offset(size, content, position, margin) {
    const spare = size - content * k
    if (spare >= 2 * margin) return spare / 2
    return Math.max(spare - margin, Math.min(margin, size / 2 - position * k))
  }
  const { width, top, bottom } = mapFrame()
  go(offset(width, graphWidth, x, Math.min(64, width * .045)),
    top + offset(bottom - top, graphHeight, y, 36), k, animate)
}

function locate(m, animate = true) {
  const { width, top, bottom } = mapFrame()
  const k = Math.max(zoom.scaleExtent()[0], Math.min((width - 20) / w, (bottom - top - 12) / h, Math.max(.9, transform().k)))
  center(m.x * dx + w / 2, m.y * dy + h / 2, k, animate)
  const el = document.querySelector(`#world [data-id="${m.id}"]`)
  el.classList.add('focused')
  setTimeout(() => el.classList.remove('focused'), 1700)
}

// Route branches between levels so arrows always enter from above.
function connection({ from, to, label }, color, mini) {
  const a = byId.get(from), b = byId.get(to)
  // The Losers bypasses both the Supergirl and Blue Beetle branches on the left.
  const outside = from === 127
  const x = a.x * dx + (outside ? w / 4 : w / 2), y = a.y * dy + h
  const direction = Math.sign(b.x - a.x)
  // Turn late if the destination column is occupied. Use the gap if both columns are occupied.
  const blocked = column => story.columns[column].slice(a.y + 1, b.y).some(Boolean)
  const late = direction && blocked(b.x)
  const detour = late && blocked(a.x)
  const others = story.links.filter(link => link.to === to && link.from !== from)
  const sameSide = others.some(link => byId.get(link.from).x === a.x)
  const merge = direction && others.length
  const offset = sameSide ? (detour ? 32 : 82) : 54
  const end = b.x * dx + w / 2 - (merge ? direction * offset : 0)
  const ey = b.y * dy - 8
  const bend = late ? ey - 26 : y + 34
  let path
  if (detour) {
    const gap = outside ? -(dx - w) / 2 : x + direction * dx / 2
    const r = direction * 22
    const turn = outside ? -r : r
    path = `M${x} ${y} v12 q0 22 ${turn} 22 H${gap - turn} q${turn} 0 ${turn} 22 V${ey - 62} q0 22 ${r} 22 H${end - r} q${r} 0 ${r} 22 V${ey}`
  } else if (direction) {
    path = `M${x} ${y} V${bend - 22} q0 22 ${direction * 22} 22 H${end - direction * 22} q${direction * 22} 0 ${direction * 22} 22 V${ey}`
  } else {
    path = `M${x} ${y} V${ey}`
  }
  if (mini) return `<path d="${path}" stroke="${color}" fill="none" stroke-width="15"/>`
  return `<g class="link" data-end="${to}" stroke="${color}">
    <title>${t(label)} · ${titleOf(a)} → ${titleOf(b)}</title>
    <path d="${path}"/>
    <circle cx="${x}" cy="${y}" r="3" fill="${color}"/>
    <path transform="translate(${end} ${ey})" d="M-5 -6 L0 0 L5 -6"/>
  </g>`
}

function drawMap() {
  const labels = [...new Set(story.links.map(link => link.label))]
  const paths = mini => story.links.map(link => connection(link, palette[labels.indexOf(link.label)], mini)).join('')
  graphWidth = (story.columns.length - 1) * dx + w
  graphHeight = Math.max(...story.columns.map(column => column.length - 1)) * dy + h
  $('world').innerHTML = `<svg id="edges" width="${graphWidth}" height="${graphHeight}" aria-hidden="true">${paths(false)}</svg>` + story.movies.map(card).join('')
  $('legend').innerHTML = labels.length ? labels.map((label, i) => `<span><i style="color:${palette[i]}"></i>${t(label)}</span>`).join('') : `<span>${t('Watch in any order')}</span>`
  const mini = $('mini')
  mini.setAttribute('viewBox', `-60 -60 ${graphWidth + 120} ${graphHeight + 120}`)
  mini.innerHTML = paths(true) + story.movies.map(m =>
    `<rect data-dot="${m.id}" x="${m.x * dx}" y="${m.y * dy}" rx="33" width="${w}" height="${h}"/>`
  ).join('') + '<rect id="window" fill="#438dff2e" stroke="#61a0ff" stroke-width="1.25" vector-effect="non-scaling-stroke" rx="38"/>'
}

$('zoomIn').onclick = () => motion().call(zoom.scaleBy, 1.25)
$('zoomOut').onclick = () => motion().call(zoom.scaleBy, .8)
$('scale').onclick = () => motion().call(zoom.scaleTo, 1)
$('fitButton').onclick = () => resetView(true)
$('reset').onclick = () => resetView()
$('mini').onclick = e => {
  const point = new DOMPoint(e.clientX, e.clientY).matrixTransform($('mini').getScreenCTM().inverse())
  center(point.x, point.y)
}
$('viewport').addEventListener('focusin', e => {
  const card = e.target.closest('.card')
  if (!card || !e.target.matches(':focus-visible')) return
  const rect = card.getBoundingClientRect()
  const frame = $('viewport').getBoundingClientRect()
  const { top, bottom } = mapFrame()
  if (rect.left < frame.left || rect.top < frame.top + top ||
      rect.right > frame.right || rect.bottom > frame.top + bottom) locate(byId.get(+card.dataset.id))
})
// Rotation can change the map bounds even while a movie dialog is open.
new ResizeObserver(() => {
  if (library) return
  const { width, height } = mapFrame()
  if (width === layout.width && height === layout.height) return
  resetView(false, false)
  if ($('details').open) locate(byId.get(+$('showMap').dataset.jump), false)
}).observe($('viewport'))

function closeMenus() {
  $('filters').hidden = $('universes').hidden = true
  $('universe').setAttribute('aria-expanded', false)
  $('filterButton').setAttribute('aria-expanded', false)
}
function menu(button, panel) {
  $(button).onclick = () => {
    const open = $(panel).hidden
    closeMenus()
    $(panel).hidden = !open
    $(button).setAttribute('aria-expanded', open)
  }
}
menu('universe', 'universes')
menu('filterButton', 'filters')
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.popover, #universe, #filterButton')) closeMenus()
})
function clearFilters() {
  for (const field of filters) field.value = ''
}
for (const decade of [1990, 2000, 2010, 2020]) $('decade').add(new Option(decade + 's', decade))
function applyFilters() {
  updateProgress()
  if (library) $('library').scrollTop = 0
  else {
    const first = story.movies.find(matches)
    if (!activeFilters()) resetView()
    else if (first) locate(first)
  }
}
for (const field of filters) field.onchange = applyFilters
$('sort').onchange = render
$('clearFilters').onclick = $('empty').querySelector('button').onclick = () => {
  clearFilters()
  $('sort').value = 'new'
  if (library) render()
  else applyFilters()
  closeMenus()
}
$('universes').onclick = e => {
  const button = e.target.closest('[data-group]')
  if (!button) return
  const group = stories[+button.dataset.group]
  if (library) collection = group ?? null
  else story = group
  clearFilters()
  render()
  $('universe').focus()
}
function switchView(toLibrary, status = '') {
  library = toLibrary
  collection = null
  clearFilters()
  $('status').value = status
  render()
}
$('mapTab').onclick = () => switchView(false)
$('libraryTab').onclick = () => switchView(true)
$('progress').onclick = () => switchView(true, 'watched')
$('helpButton').onclick = () => $('help').showModal()

function jump(m) {
  story = m.story
  $('details').close()
  $('searchDialog').close()
  switchView(false)
  locate(m)
}

function search() {
  const normalize = value => value.toLowerCase().replaceAll('ё', 'е').replaceAll('э', 'е')
    .replaceAll('лего', 'lego').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const query = normalize($('query').value)
  const words = query.split(' ')
  const exact = m => normalize(m.title) === query || normalize(ruTitles[m.id]) === query
  const list = movies.filter(m => {
    const key = normalize([m.title, ruTitles[m.id], aliases[m.id], m.year, m.story.name,
      ru[m.story.name], m.story.alias, m.upcoming ? 'upcoming announced скоро анонс' : '',
      m.short ? 'shorts short films короткометражка короткометражки короткий метр' : ''].join(' '))
    // A part number such as 2 must not match the year 2012.
    return words.every(word => /^\d$/.test(word) ? key.split(' ').includes(word) : key.includes(word))
  }).sort((a, b) => Number(exact(b)) - Number(exact(a)))
  $('results').innerHTML = list.map(m =>
    `<button data-jump="${m.id}">${art(m, true)}<span>${titleOf(m)}<small>${m.year ?? t('Date TBA')} · ${collectionLabel(m)}</small></span>${isWatched(m) ? icon('check') : ''}</button>`
  ).join('') || `<p>${t('No matching movies. Try a different title or year.')}</p>`
  $('results').scrollTop = 0
}
// Only the search dialog follows the on-screen keyboard. CSS sizes the app.
function fitSearch() {
  const visual = window.visualViewport
  if (!visual || !$('searchDialog').open) return
  $('searchDialog').style.setProperty('--visual-top', visual.offsetTop + 'px')
  $('searchDialog').style.setProperty('--visual-height', visual.height + 'px')
}
window.visualViewport?.addEventListener('resize', fitSearch)
window.visualViewport?.addEventListener('scroll', fitSearch)
$('searchButton').onclick = () => {
  closeMenus()
  $('query').value = ''
  search()
  $('searchDialog').showModal()
  fitSearch()
  $('query').focus()
}
$('query').oninput = search
$('query').onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault()
    $('results').querySelector('button')?.click()
  }
  if (e.key === 'ArrowDown') $('results').querySelector('button')?.focus()
}

function collectionLabel(m) {
  return t(m.story.name) + (m.short ? ' · ' + t('Short film') : '')
}

function details(m) {
  const note = (lang === 'ru' ? ruNotes : viewingNotes)[m.id]
  const incoming = m.story.links.filter(l => l.to === m.id)
  const outgoing = m.story.links.filter(l => l.from === m.id)
  const previous = incoming.filter(l => l.label !== 'Optional shorts').map(l => l.from)
  const shorts = incoming.filter(l => l.label === 'Optional shorts').map(l => l.from)
  const next = outgoing.map(l => l.to)
  // Offer Constantine's epilogue and a direct route to the next feature.
  if (m.id === 80) next.push(126, 81)
  if (m.id === 126 || m.id === 81) previous.push(80)
  function links(title, ids) {
    if (!ids.length) return ''
    return `<h3>${t(title)}</h3>` + ids.map(id =>
      `<button class="jump" data-jump="${id}">${titleOf(byId.get(id))}${icon('arrow')}</button>`
    ).join('')
  }
  $('details').innerHTML = `<button data-close aria-label="${t('Close movie details')}">${icon('close')}</button>
    ${art(m)}
    <div class="info">
      <p class="collection">${collectionLabel(m)}</p>
      <h2 id="movieTitle">${titleOf(m)}</h2>
      ${lang === 'ru' ? `<p lang="en" class="original">${m.title}</p>` : ''}
      ${meta(m)}
      ${note ? `<p>${note}</p>` : ''}
      <div class="actions">
        ${m.upcoming ? '' : `<button class="primary" data-toggle="${m.id}" id="detailToggle"></button>`}
        <button id="showMap" data-jump="${m.id}">${icon('map-icon')}${t('Show on map')}</button>
      </div>
      ${links('Watch before', previous)}
      ${links(outgoing.some(l => l.label === 'Optional shorts') ? 'Related movie' : 'Watch next', next)}
      ${links('Optional shorts', shorts)}
      ${!previous.length && !next.length && !shorts.length ? `<p class="footnote">${t('You can watch this movie on its own.')}</p>` : ''}
    </div>`
  updateProgress()
  $('details').showModal()
  $('details').scrollTop = 0
}
document.addEventListener('click', e => {
  const button = e.target.closest('button')
  if (button) {
    const data = button.dataset
    if (data.toggle) toggle(+data.toggle)
    if (data.open) details(byId.get(+data.open))
    if (data.jump) jump(byId.get(+data.jump))
    if (button.hasAttribute('data-close')) button.closest('dialog').close()
  }
  if (e.target.matches('dialog')) {
    const r = e.target.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close()
  }
})
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
  if (e.key === 'Escape') closeMenus()
  if (e.key === '/') {
    e.preventDefault()
    $('searchButton').click()
    return
  }
  if (library || e.target.closest('.popover')) return
  if (e.key === '+' || e.key === '=') $('zoomIn').click()
  if (e.key === '-') $('zoomOut').click()
  const arrows = { ArrowRight: [-1, 0], ArrowLeft: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] }
  const direction = arrows[e.key]
  if (direction) {
    e.preventDefault()
    const { x, y, k } = transform()
    go(x + direction[0] * 110, y + direction[1] * 110, k, false)
  }
})

try {
  if (localStorage.getItem(languageKey) === 'ru') lang = 'ru'
} catch { /* Storage is optional for browsing. */ }
setLanguage(lang)
openProgress()
