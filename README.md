# DC Animated Atlas

[Open DC Animated Atlas](https://eugeny-dementev.github.io/animated-dc/) to explore connected DC animated movies and track your progress in English or Russian.

This static movie guide uses [D3 zoom](https://d3js.org/d3-zoom) for camera movement. Fixed positions and SVG arrows keep each viewing path stable.

GitHub Pages publishes the root of `main` directly. The hosted site and the local Docker site store progress separately in your browser.

## Run locally with Docker

Start Docker Desktop. Run this command from the project directory to start the site or apply changes.

```powershell
docker compose up -d --build
```

Open [DC Animated Atlas](http://127.0.0.1:4173/) on this computer. Docker restarts the container when the engine starts unless you stopped it manually.
Run `docker compose down` to remove the container. Your browser keeps your progress.

For static hosting, copy `index.html`, `manifest.json`, `style.css`, `movies.js`, `stories.js`, `ru.js`, `app.js` and the `assets` directory together. The site loads all assets locally. See [artwork credits](ARTWORK.md) for sources. The library and font licenses are in `assets/vendor`.

## Use on an iPhone

Open [the hosted site](https://eugeny-dementev.github.io/animated-dc/) on your phone. The local Docker address works on the host computer only.
In Safari, choose **Share → Add to Home Screen**. Enable [Open as Web App](https://support.apple.com/guide/iphone/iphea86e5236/ios) and tap **Add**. Launch the site from its icon to use standalone mode.

The layout uses `100dvh` in a browser tab and `100vh` in standalone mode. Keep safe-area padding inside the page height.
Only the search dialog uses VisualViewport measurements to stay above the keyboard.

## Use the map

- Select **RU** for Russian or **EN** for English. The browser saves this choice in local storage.
- Select the collection name to change the map. Follow the arrows from top to bottom.
- Choose **Library → Filters → Format → Short films** to see all five shorts. On the map, the same filter highlights matches.
- Drag to pan. Scroll or pinch to zoom. Select the frame icon to see the whole map.
- Select a movie for related titles. Press `/` to search in English or Russian across all collections.
- Select a check mark to toggle watched status. Select the watched counter in the navigation bar to see all watched movies.

Both languages share the same watched IDs in IndexedDB. Use the same browser profile, hostname and port to keep your progress. Clearing site data removes it.

## Catalog

The December 2026 snapshot covers DC animated movie releases from 1990 onward. The first entry is *Batman: Mask of the Phantasm* (1993). The catalog includes theatrical films, home releases, television movies, crossovers, separately released feature cuts and selected DC Showcase shorts. It excludes TV series, individual episodes and duplicate editions.

The [film list](https://en.wikipedia.org/wiki/List_of_films_based_on_DC_Comics_publications#Animated_films) and DC’s [Batman](https://www.dc.com/blog/2025-09-29/how-to-watch-batman-s-animated-movies-in-order) and [Superman](https://www.dc.com/blog/2025/06/18/how-to-watch-superman-s-animated-movies-in-order) guides informed the catalog. Arrows connect related stories. Numbers suggest a viewing order within each collection. The [Flashpoint timeline](https://www.dc.com/blog/2020/05/29/age-of-apokolips-binging-d-cs-animated-movie-universe) also includes the feature cut of *Constantine: City of Demons*.

The Tomorrowverse map starts with [Constantine’s epilogue to *Apokolips War*](https://www.dc.com/blog/2022/05/03/dc-showcase-takes-us-to-some-of-the-wilder-corners-of-the-dc-universe). You can also start with *Superman: Man of Tomorrow*.
*The Losers*, *Adam Strange*, *Blue Beetle* and *Kamandi: The Last Boy on Earth!* introduce characters from different worlds. The orange arrows show where those characters appear. [The Losers and Kamandi return in the final part of the Crisis trilogy](https://www.dc.com/blog/2024/07/31/crisis-on-infinite-earths-part-three-is-a-celebration-of-dc-s-animated-legacy). Watch the trilogy from Part One.

These four shorts are optional. Each short has its own watched status. The atlas counts each film once, even when distributors bundle several shorts together.

[KnightsEnd](https://dcanimated.com/batman-knightfall/) and [Dynamic Duo](https://marketingpartnerships.com/properties/dynamic-duo/) have announced release years. [Metal Men](https://www.awn.com/animationworld/conversation-john-musker) and the [Milestone feature](https://www.dc.com/blog/2021/10/16/new-milestone-media-details-fresh-from-dc-fan-dome) have no confirmed dates. Announcements do not guarantee release. Upcoming movies do not count toward watched totals.

## Maintain the catalog

1. Edit `movies.js`. Keep each ID stable. Use zero minutes for unreleased titles and a null year for undated projects.
2. Add the corresponding `assets/art/<id>.webp` and update `ARTWORK.md`.
3. Place each movie once in `stories.js`. Each column runs from top to bottom. Use null cells for gaps.
4. Connect related movies to later rows. Leave independent movies unconnected.
5. Add the Russian title and any viewing notes to `ru.js`. Record the [title source](TITLES-RU.md).
6. Run `node check.cjs` to validate IDs, artwork, translations, placements and link direction.

## Check the mobile layout

With the site running, use Playwright CLI to simulate an installed WebKit app with an underreported viewport height.

```powershell
playwright-cli open --browser=webkit http://127.0.0.1:4173/
playwright-cli run-code --filename=check-mobile.js
playwright-cli close
```

For a device check, open the Home Screen app in both orientations. Check the navigation bar and search results with the keyboard open.
