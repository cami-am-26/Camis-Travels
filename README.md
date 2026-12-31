# Cami's Travels

A personal travel dashboard: trips on a globe, how far they add up to, a stamp for every country, and the photos, stories and tips from each place.

**Live app:** https://camis-travels.vercel.app

**Status:** online, with trips added little by little.

## How the code is organized

The app is plain HTML, CSS and JavaScript, so there is nothing to install or build.

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The page, its styles, the map and the Explore tab |
| `dashboard.js`, `globe.js` | The Dashboard tab: metrics, charts, timeline and the globe |
| `stamps.js`, `countries.js` | The Stamps tab and the facts for each country |
| `shared.js` | Database, login, photos and map. Both apps use the same copy |
| `config.js` | Public address and key of the database, and the links between the two apps |
| `vendor/` | Map, globe and database libraries, country shapes and flags |
| `mockup/` | The original clickable mockup |

To run it on a computer, serve this folder with any web server, such as `npx serve`.

## Try the mockup

Download this repository and open [`mockup/index.html`](mockup/index.html) in a browser. The sample trips are invented, drawings stand in for photos, and anything you add stays in your browser.

## What it does

The app shows every place Cami has visited on a world map. Each city has its own page, and one trip can include several cities. For example, Amsterdam, Istanbul and Cairo can be three pins joined by one route.

It is designed for phones first and also works on a computer. The app is in English.

## Screens

The app has three tabs: a floating bar at the bottom on a phone, a side bar on a computer.

- **Dashboard:** a globe with each trip as a connected route, a year filter, miles or kilometers, and these metrics: total distance, distance by plane, by car and by other transport, share of the way around the Earth, trips, continents, countries, cities, activities, food spots, distance by trip and by year, records and a timeline. The arrows under the globe step through the trips. The same numbers are also in a table.
- **Explore:** search, the map with one pin per city, the trips and every recommendation. The city always appears with its country. Pins that are too close together group into one with a number.
- **Stamps:** one stamp per country, with its flag, capital, population, official languages, the month of the first visit and links to its trips. A trip to a new country adds its stamp by itself.
- **Place:** photos, a short summary, tips that can be filtered by type, and the other places on the same trip.
- **Trip:** its places in order and the route on the map.
- **Search:** by city, country or tip. If nothing matches, it says so and suggests countries.
- **Add or edit a place:** for the owner only.

## Colors

Aquatic tones against reddish, earthy ones. The app has a light and a dark version.

| Color | Light | Used for |
|---|---|---|
| Aqua | `#7fd8cf` | Sea and highlights |
| Night burgundy | `#16070c` | Background of the globe and the tab bar |
| Burgundy | `#7d1b34` | Pins and main buttons |
| Terracotta | `#c8643c` | Routes and selected items |
| Sand | `#fdf5ea` | Land |
| Dark reddish brown | `#3b1219` | Text |

In the charts, teal `#0f9688` is plane, burgundy `#9b2247` is car and ochre `#c47f1d` is train, bus and boat. The three were checked to be distinguishable for people with color blindness.

## First version: the skeleton

The first version is the complete working app with the real content still to come. It includes:

- Dashboard, map, place, trip, search and the form to add or edit a place.
- The owner login and the shared database.
- The final colors, in light and dark versions.
- Clear empty screens where there is no content yet. No invented content goes online.

One real example is loaded first, to check that everything works before adding more.

## What it stores

| Item | Details |
|---|---|
| Trip | Name, starting city and its places in order |
| Place | City, country, map location, month and year, and how Cami got there (plane, train, bus, car or boat) |
| Summary | A short text about the visit, including side trips and nearby spots |
| Tips | Name, short advice and type: Do, See, Eat or Buy |
| Photos | Up to 10 per place; the first is the cover |

## Rules

- Only the owner can add, edit or delete, after logging in.
- Anyone with the link can view and search without an account.
- Dates show only the month and year.
- A city visited more than once keeps one pin, and its page shows every visit.
- Distance is an estimate and includes the way home. Plane and boat legs are straight lines between cities. Car, train and bus legs are straight lines plus 25%, because roads and tracks bend.
- The way home counts with the same transport as the first leg, and only when the starting city is known.
- Country facts: capitals and languages come from [world-countries](https://github.com/mledoze/countries) (ODbL), flags from [flag-icons](https://github.com/lipis/flag-icons) (MIT) and population from the World Bank, 2025, [as published by Destatis](https://www.destatis.de/EN/Themes/Countries-Regions/International-Statistics/Data-Topic/Tables/BasicData_Population.html). A country without a figure shows no population.
- "Activities" counts the Do tips, and "Food spots" counts the Eat tips.
- Photos are made smaller when uploaded, and their location data is removed.
- Faces are blurred before uploading when Cami asks for it. House numbers and exact addresses of places to stay are left out unless Cami wants them shown.
- Personal photos and content live in the app's database, never in this repository.
- The owner sees how much photo storage is used, with a warning at 80%.

## How content gets added

1. Cami sends the notes and photos in the Claude project, in Spanish or English and in any order.
2. Claude decides which app it belongs to, puts it in order and writes it in English.
3. If something is missing or unclear, Claude asks. Nothing is made up.
4. Cami checks it, and then Claude uploads it to the app.

**What to send for a trip:** the city and country, month and year, what you did, any tips (do, see, eat or buy), up to 10 photos and which one is the cover. For the distance, also the starting city and how you got there.

Cami can also add content directly in the app after logging in.

## Planned tools

Everything should run on free plans.

| Tool | Used for |
|---|---|
| GitHub | Code |
| Supabase | Database, login and photos |
| Vercel | Putting the app online |
| OpenStreetMap | Map data |

The database setup for both apps is in [`supabase/migrations`](supabase/migrations).

## Connection with Restaurant recommendations

[Restaurant recommendations](https://github.com/cami-am-26/restaurant-recommendations) is a separate app with its own link. Both apps will share one Supabase project, with one owner login and one photo storage limit. A city page here could show the restaurants reviewed in that city.

## Next steps

- [x] Approve the definition and mockup
- [x] Create the repository
- [x] Add the mockup to this repository
- [x] Plan and approve the shared data and permissions for both apps
- [x] Create the database, permissions and photo space in Supabase
- [x] Create the owner login
- [x] Turn off new sign-ups in Supabase
- [x] Build the skeleton
- [x] Load the first real trip as a test
- [x] Publish on Vercel
- [ ] Test on a phone
- [ ] Add the other trips little by little

## Later ideas

- Comments from visitors
- A list of places to visit
- The app in Spanish and English
