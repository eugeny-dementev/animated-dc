// Run with node check.cjs after changing the static catalog or viewing paths.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const manifest = require('./manifest.json')
assert.equal(manifest.display, 'standalone')
for (const { src, sizes } of [...manifest.icons, { src: 'assets/icon-180.png', sizes: '180x180' }]) {
  const png = fs.readFileSync(path.join(__dirname, src))
  assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), sizes, src)
}

const scripts = ['movies.js', 'stories.js', 'ru.js'].map(file => fs.readFileSync(path.join(__dirname, file), 'utf8'))
const { movies, stories, byId, ruTitles, ru, viewingNotes, ruNotes } = vm.runInNewContext(
  scripts.join('\n') + '\n;({ movies, stories, byId, ruTitles, ru, viewingNotes, ruNotes })')

assert.equal(byId.size, movies.length, 'Duplicate movie ID')
assert.equal(Object.keys(ruTitles).length, movies.length)
assert.deepEqual(Object.keys(ruNotes), Object.keys(viewingNotes))
assert.equal(ruTitles[35], 'Лига Справедливости: Парадокс источника конфликта')
assert.equal(ruTitles[74], 'Бэтмен: Тихо!')
assert(ruNotes[71].includes('«' + ruTitles[74] + '»'))
const references = fs.readFileSync(path.join(__dirname, 'TITLES-RU.md'), 'utf8')
const placed = new Set()
for (const story of stories) {
  assert(ru[story.name], 'Missing Russian collection name for ' + story.name)
  const ids = story.columns.flat().filter(Boolean)
  for (const id of ids) {
    assert(!placed.has(id), 'Duplicate placement for ' + id)
    placed.add(id)
    assert.equal(byId.get(id).story, story)
  }
  if (story.order) {
    assert.deepEqual(story.order.slice().sort(), ids.slice().sort(), 'Invalid viewing order for ' + story.name)
  }
  for (const { from, to, label } of story.links) {
    assert(ru[label], 'Missing Russian branch name for ' + label)
    assert(ids.includes(from) && ids.includes(to), 'Link leaves its collection')
    assert(byId.get(from).y < byId.get(to).y, 'Link must point down from ' + from + ' to ' + to)
    assert(byId.get(from).number < byId.get(to).number, 'Viewing order goes backwards')
  }
}
for (const { id, title, year, minutes, upcoming } of movies) {
  assert.match(ruTitles[id], /[а-яё]/i, title)
  assert(references.includes(`| ${id} | ${title} | [${ruTitles[id]}](`), 'Check Russian title or source for ' + title)
  assert(placed.has(id), 'Missing card for ' + title)
  assert(year >= 1990 || (year === null && upcoming), title)
  assert(Number.isInteger(minutes) && minutes >= 0, title)
  assert(fs.statSync(path.join(__dirname, 'assets', 'art', id + '.webp')).size > 0, title)
}
const main = byId.get(35).story
assert.equal(main.order.at(-1), 80)
assert(main.links.some(edge => edge.from === 35 && edge.to === 37))
assert(main.links.some(edge => edge.from === 68 && edge.to === 71))
const tomorrow = byId.get(81).story
assert.deepEqual(Array.from(tomorrow.order), [126, 127, 128, 81, 84, 85, 86, 90, 92, 95, 129, 130, 99, 100, 101])
const shorts = movies.filter(m => m.short)
assert.equal(shorts.length, 5)
for (const [id, target] of [[126, 81], [127, 101], [128, 90], [129, 99], [130, 101]]) {
  const movie = byId.get(id)
  assert(movie.short && !movie.upcoming && viewingNotes[id], movie.title)
  assert(tomorrow.links.some(edge => edge.from === id && edge.to === target), movie.title)
}
assert.equal(byId.get(24).story.links.length, 0)
console.log(movies.length, 'movies checked across', stories.length, 'collections')
