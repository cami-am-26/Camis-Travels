# Cami's Travels

A travel map and blog: tap a pin to see photos, stories and tips on what to do, see, eat and buy.

**Live app:** https://camis-travels.vercel.app

**Status:** the skeleton is online and ready for the first real content.

## How the code is organized

The app is plain HTML, CSS and JavaScript, so there is nothing to install or build.

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The app |
| `shared.js` | Database, login, photos and map. Both apps use the same copy |
| `config.js` | Public address and key of the database, and the links between the two apps |
| `vendor/` | Map and database libraries, and country shapes |
| `mockup/` | The original clickable mockup |

To run it on a computer, serve this folder with any web server, such as `npx serve`.

## Try the mockup

Download this repository and open [`mockup/index.html`](mockup/index.html) in a browser. The sample trips are invented, drawings stand in for photos, and anything you add stays in your browser.

## What it does

The app shows every place Cami has visited on a world map. Each city has its own page, and one trip can include several cities. For example, Amsterdam, Istanbul and Cairo can be three pins joined by one route.

It is designed for phones first and also works on a computer. The app is in English.

## Screens

- **Home:** totals for countries, cities, trips, activities and food spots, plus the miles and kilometers flown, times around the world and progress to the Moon. A house button returns here from any screen.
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

## First version: the skeleton

The first version is the complete working app with the real content still to come. It includes:

- Home, map, place, trip, search and the form to add or edit a place.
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
- Distance is an estimate. It adds up straight lines for plane legs, plus the flight home.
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

**What to send for a trip:** the city and country, month and year, what you did, any tips (do, see, eat or buy), up to 10 photos and which one is the cover. For the miles, also the starting city and how you got there.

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
- [ ] Load the first real trip as a test
- [x] Publish on Vercel
- [ ] Test on a phone
- [ ] Add the other trips little by little

## Later ideas

- Comments from visitors
- A list of places to visit
- The app in Spanish and English
