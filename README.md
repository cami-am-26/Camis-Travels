# Cami's Travels

A travel map and blog: tap a pin to see photos, stories and tips on what to do, see, eat and buy.

**Status:** the clickable mockup is approved. The real app is not built yet.

## Try the mockup

Download this repository and open [`mockup/index.html`](mockup/index.html) in a browser. The sample trips are invented, drawings stand in for photos, and anything you add stays in your browser.

## What it does

The app shows every place Cami has visited on a world map. Each city has its own page, and one trip can include several cities. For example, Amsterdam, Istanbul and Cairo can be three pins joined by one route.

It is designed for phones first and also works on a computer. The app is in English.

## Screens

- **Home:** totals for countries, cities, trips and food spots, plus the miles and kilometers flown, times around the world and progress to the Moon. A house button returns here from any screen.
- **Map:** always visible, with one pin per city. Pins that are too close together group into one with a number.
- **Place:** photos, a short summary, tips that can be filtered by type, and the other places on the same trip.
- **Trip:** its places in order and the route on the map.
- **Search:** by city, country or tip. If nothing matches, it says so and suggests countries.
- **Add or edit a place:** for the owner only.

## Colors

Aquatic tones against reddish, earthy ones. The app has a light and a dark version.

| Color | Light | Used for |
|---|---|---|
| Aqua | `#7fd8cf` | Sea and highlights |
| Burgundy | `#7d1b34` | Pins, main buttons and the distance card |
| Terracotta | `#c8643c` | Routes and selected items |
| Sand | `#fdf5ea` | Land |
| Dark reddish brown | `#3b1219` | Text |

## What it stores

| Item | Details |
|---|---|
| Trip | Name, starting city and its places in order |
| Place | City, country, map location, month and year, and how Cami got there (plane, train, bus, car or boat) |
| Summary | A short text about the visit |
| Tips | Name, short advice and type: Do, See, Eat or Buy |
| Photos | Up to 10 per place; the first is the cover |

## Rules

- Only the owner can add, edit or delete, after logging in.
- Anyone with the link can view and search without an account.
- Dates show only the month and year.
- A city visited more than once keeps one pin, and its page shows every visit.
- Distance is an estimate. It adds up straight lines for plane legs, plus the flight home.
- "Food spots" counts the Eat tips.
- Photos are made smaller when uploaded, and their location data is removed.
- The owner sees how much photo storage is used, with a warning at 80%.

## Planned tools

Everything should run on free plans.

| Tool | Used for |
|---|---|
| GitHub | Code |
| Supabase | Database, login and photos |
| Vercel | Putting the app online |
| OpenStreetMap | Map data |

## Connection with Restaurant recommendations

[Restaurant recommendations](https://github.com/cami-am-26/restaurant-recommendations) is a separate app with its own link. Both apps will share one Supabase project, with one owner login and one photo storage limit. A city page here could show the restaurants reviewed in that city.

## Next steps

- [x] Approve the definition and mockup
- [x] Create the repository
- [x] Add the mockup to this repository
- [ ] Plan the shared data and permissions for both apps, and approve them before creating anything in Supabase
- [ ] Build the app
- [ ] Publish on Vercel and test on a phone
- [ ] Add the real trips

## Later ideas

- Comments from visitors
- A list of places to visit
- The app in Spanish and English
