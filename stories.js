// Each column runs from top to bottom. Paths can also connect columns.
const stories = [
  {
    name: 'DC Animated Movie Universe',
    alias: 'DCAMU',
    columns: [
      [null, 38, 42, 47, 50, 57],
      [35, 37, 40, 68, 71, 74, 80],
      [null, 65, 56, 118, null, 77],
    ],
    paths: [
      ['Main story', 35, 37, 40, 68, 71, 74, 80],
      ['Bat-Family & Titans', 35, 38, 42, 47, 50, 57, 80],
      ['Justice League Dark', 37, 56, 118, 80],
      ['Side stories', 35, 65],
      ['Side stories', 77, 80],
    ],
    order: [35, 37, 38, 40, 42, 47, 50, 56, 57, 65, 68, 118, 71, 74, 77, 80],
  },
  {
    name: 'Tomorrowverse',
    columns: [
      [null, 85, 86],
      [81, 84, 90, 95, 99, 100, 101],
      [null, null, 92],
    ],
    paths: [
      ['Main story', 81, 84, 90, 95, 99, 100, 101],
      ['Batman', 85, 86, 95],
      ['Supergirl', 81, 92, 99],
    ],
    order: [81, 84, 85, 86, 90, 92, 95, 99, 100, 101],
  },
  {
    name: 'DC Animated Universe',
    alias: 'DCAU',
    columns: [[2, 11, 13, 59], [null, null, 12], [null, null, 72]],
    paths: [['Batman', 2, 11, 13, 59], ['Batman Beyond', 11, 12]],
    order: [2, 11, 12, 13, 59, 72],
  },
  { name: 'Batman: Knightfall', columns: [[105, 106, 109]] },
  {
    name: 'Batman collections',
    columns: [[31, 32], [43, 45, 54], [55, 61], [66, 104]],
  },
  { name: 'Justice League & Superman', columns: [[22, 25], [23, 29], [94, 97]] },
  { name: 'Watchmen', columns: [[102, 103]] },
  {
    name: 'Teen Titans',
    columns: [[16, null, 122], [4, 76, 89]],
    paths: [['Teen Titans Go!', 4, 76, 89], ['Crossovers', 16, 76], ['Crossovers', 76, 122]],
    order: [16, 4, 76, 122, 89],
  },
  {
    name: 'DC Super Hero Girls',
    columns: [[49, 53, 58, 70], [60, 67]],
  },
  {
    name: 'LEGO DC',
    columns: [[34, 3], [41, 46, 48, 51, 64, 69, 75, 79]],
    paths: [['Justice League', 41, 46, 48, 51, 64, 69, 75, 79]],
  },
  {
    name: 'Standalone movies',
    columns: [
      [14, 21, 33, 62, 82, 93, 125],
      [15, 24, 36, 63, 83, 96],
      [17, 26, 39, 117, 87, 98],
      [18, 27, 44, 73, 88, 6],
      [19, 28, 52, 78, 5, 9],
      [20, 30, 116, 120, 91, 124],
    ],
    paths: [],
  },
]

const byId = new Map(movies.map(movie => [movie.id, movie]))
for (const story of stories) {
  story.links = []
  story.paths ??= story.columns.map(column => ['Watch order', ...column])
  for (const [label, ...path] of story.paths) {
    for (let i = 1; i < path.length; i++) {
      story.links.push({ from: path[i - 1], to: path[i], label })
    }
  }
  story.movies = []
  story.columns.forEach((column, x) => column.forEach((id, y) => {
    if (!id) return
    const movie = byId.get(id)
    const connected = story.links.some(link => link.from === id || link.to === id)
    const number = story.order ? story.order.indexOf(id) + 1 : connected ? y + 1 : 0
    Object.assign(movie, { story, x, y, number })
    story.movies.push(movie)
  }))
  story.movies.sort((a, b) => a.number - b.number)
}

const viewingNotes = {
  35: 'Start here for the timeline that leads to Apokolips War. Follow the League, Bruce and Damian, or the consequences of Barry’s choice.',
  37: 'The League forms in the new timeline. Throne of Atlantis follows the team. Justice League Dark takes Batman into the supernatural.',
  38: 'Meet Damian Wayne here. His story continues through Batman vs. Robin and Bad Blood before he joins the Titans.',
  40: 'The League meets Aquaman. Continue with the Superman films to follow the team toward Apokolips War.',
  47: 'This closes the opening Batman trilogy. Follow Damian into the Teen Titans next.',
  50: 'The two teams meet here. Watch Bad Blood first for Damian’s story and Throne of Atlantis for the League.',
  56: 'This introduces Constantine to Batman’s circle. City of Demons is an optional detour before Apokolips War.',
  57: 'Watch Justice League vs. Teen Titans first to see how Damian joins the team.',
  65: 'A character from Flashpoint returns in this side story. The main League films do not depend on it.',
  68: 'Watch this and Reign of the Supermen together. They tell one story across two movies.',
  71: 'This concludes The Death of Superman. Hush picks up with Batman in the same timeline.',
  74: 'The story returns to Gotham. Watch the earlier Batman films for the family history behind Bruce’s choices.',
  77: 'Diana’s origin is a side story. You can watch it independently or before the finale.',
  80: 'The League, Titans and supernatural branches meet here. Superman: Man of Tomorrow opens the next timeline.',
  81: 'This starts the Tomorrowverse. You can begin here or watch Apokolips War first for the change of timeline.',
  85: 'The two Long Halloween films tell one case. You can start the Batman branch here.',
  95: 'This brings Superman, Batman and Wonder Woman together before Crisis on Infinite Earths.',
  99: 'Watch all three parts in order. The trilogy concludes the Tomorrowverse and revisits earlier timelines.',
  109: 'The announced final part of the Knightfall trilogy. The image is from the KnightsEnd comic.',
  118: 'This feature cut follows John Constantine on a separate case. Watch Justice League Dark to meet his team.',
  124: 'An animated feature about the robot team was announced in development. Its release is unconfirmed. The image is comic artwork.',
  125: 'DC announced an animated feature about Milestone heroes in Dakota. The final title and release date remain unconfirmed.',
}
