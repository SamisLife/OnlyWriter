# OnlyWriter

[![Try the demo](https://img.shields.io/badge/try_it-live_demo-ffbf70?labelColor=1a1a1b)](https://samislife.github.io/OnlyWriter/)
[![Tests](https://img.shields.io/github/actions/workflow/status/SamisLife/OnlyWriter/tests.yml?branch=main&label=tests&labelColor=1a1a1b)](https://github.com/SamisLife/OnlyWriter/actions/workflows/tests.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-ffbf70?labelColor=1a1a1b)](LICENSE)
[![Chrome extension, Manifest V3](https://img.shields.io/badge/chrome-manifest_v3-ffbf70?labelColor=1a1a1b&logo=googlechrome&logoColor=white)](#install)
[![Firefox add-on](https://img.shields.io/badge/firefox-153%2B-ffbf70?labelColor=1a1a1b&logo=firefoxbrowser&logoColor=white)](#install)
[![Pull requests welcome](https://img.shields.io/badge/pull_requests-welcome-ffbf70?labelColor=1a1a1b)](#working-on-it)

**[Try the room in your browser](https://samislife.github.io/OnlyWriter/)**. There's nothing to install, and nothing you write gets posted.

![A dim room drawn in text characters. As a post is typed, the desk lamp warms up and the city windows light.](docs/onlywriter.gif)

A Chrome and Firefox extension that turns X into a quiet room for writing. No feed, just your posts.

Open X and you get a desk by a window, drawn entirely in text characters. The room is dim and black and white until you start typing. Then the lamp warms up, color comes back to whatever its light touches, and the city outside switches on its windows. Every post you send becomes a record on the shelf, lettered with its first words.

## Rooms

Pick one with **Change room** in the sidebar. Click a picture to try it.

| [![Tall arched windows over a city at night, with a cat on the desk](docs/rooms/city-loft.jpg)](https://samislife.github.io/OnlyWriter/#city-loft)<br>**[City loft](https://samislife.github.io/OnlyWriter/#city-loft)** by [SamisLife](https://github.com/SamisLife) | [![A sleeper car with red curtains, passing mountains and small villages](docs/rooms/night-train.jpg)](https://samislife.github.io/OnlyWriter/#night-train)<br>**[Night train](https://samislife.github.io/OnlyWriter/#night-train)** by [SamisLife](https://github.com/SamisLife) |
|---|---|
| [![City lights on the ground seen from orbit, with a cat floating by the window](docs/rooms/space-station.jpg)](https://samislife.github.io/OnlyWriter/#space-station)<br>**[Space station](https://samislife.github.io/OnlyWriter/#space-station)** by [SamisLife](https://github.com/SamisLife) | [![Neon signs and a red tower outside, with a lucky cat on the desk](docs/rooms/tokyo-apartment.jpg)](https://samislife.github.io/OnlyWriter/#tokyo-apartment)<br>**[Tokyo apartment](https://samislife.github.io/OnlyWriter/#tokyo-apartment)** by [SamisLife](https://github.com/SamisLife) |
| [![A black hole with its glowing disk bent into a ring, and a cat watching it](docs/rooms/black-hole.jpg)](https://samislife.github.io/OnlyWriter/#black-hole)<br>**[Black hole](https://samislife.github.io/OnlyWriter/#black-hole)** by [SamisLife](https://github.com/SamisLife) | |

**Sound**, below the list of rooms, adds rain, rails or the hum of a station. It's off until you turn it on.

Want less going on? **Pause animations**, below the list of rooms and in the popup, holds the room still and keeps its lights off. **Keep lamp off** leaves the room moving, but nothing lights up when you write. **No room**, at the end of the list, gives you a plain black page.

**[Make your own room](CONTRIBUTING.md#add-a-room).** It's one file, and you don't need to know anything about X or browser extensions. Your name goes next to it in the list.

## Install

1. Get the code:
   ```bash
   git clone https://github.com/SamisLife/OnlyWriter.git
   ```
2. Load it in your browser:
   - **Chrome:** open `chrome://extensions` and turn on **Developer mode**. Click **Load unpacked** and choose the `OnlyWriter` folder.
   - **Firefox (153 or newer):** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and choose `manifest.json` in the `OnlyWriter` folder. Firefox removes temporary add-ons when it closes, so repeat this after a restart.
   - **Firefox for Android:** it works on phones too, but Firefox there only installs from Mozilla's add-on site. A listing is on the way.
3. Open [x.com](https://x.com) while signed in.

Open **My profile** once from the sidebar to bring your recent posts onto the shelf.

It should also work in other Chromium browsers, such as Arc, Brave and Edge. It doesn't change the X app on your phone.

## Your posts

- **Make a picture.** After you post, or from any post on your shelf, OnlyWriter can turn your words into a picture of them in your room. It's drawn in your browser, and goes nowhere unless you save or copy it.
- **See all.** Opens your whole shelf, by month, with search. It only knows the posts it has seen, so scroll through **My profile** to bring in older ones.

## Write first

If closing the feed for good is too much, turn on **Write first** in the popup. X stays closed until you've written something, then it's open for the rest of the day. Posting counts, and so does writing 100 characters without posting them. A new day starts at 4 am.

## What stays open

| Open | Closed |
|---|---|
| Writing, with X's own media, polls and scheduling | Home feed |
| Drafts | Explore, search and trends |
| Your profile and your posts | Notifications, apart from replies and mentions |
| Replies and mentions, and the posts they lead to | Other people's profiles and posts |
| Messages, if you allow them in the popup | Lists, communities, bookmarks and Grok |

Need something that's closed? Take a 10-minute break from the sidebar or the popup, and X goes back to normal until it ends.

## How it works

OnlyWriter doesn't use the X API, and it doesn't send posts itself. It hides the page around X's own post box and places that box on the desk. When you press Post, X sends it as it always does.

The shelf is filled from what's already on your screen: posts as you send them, and your own posts when you visit your profile.

## Privacy

Your shelf and settings are kept in your browser. OnlyWriter has no server, no tracking and no accounts, and it never reads your password or sign-in tokens. The only permission it asks for beyond x.com and twitter.com is storage.

## Working on it

Bug reports, ideas and pull requests are all welcome, and [adding a room](CONTRIBUTING.md) is a good first one. There's nothing to build. `preview/` has a stand-in for X that runs the real extension code without an account:

```bash
python3 preview/serve.py
```

Then open `http://localhost:4173/home`. Add `#hour=22.5` to see the room at another time of day.

The page people can try without installing is `index.html`, with its own files in `demo/`. It uses the extension's room and sidebar, so changes there show up in both. While the preview is running, it's at `http://localhost:4173/index.html`.

Run the tests with:

```bash
node --test tests/*.test.js
```

- `src/rooms/` has the rooms, one file each.
- `src/room/` draws them. `paint.js` has the drawing tools and shared objects, `scene.js` the view outside, `daylight.js` the times of day, `room.js` the lighting, `sound.js` what you hear, and `picture.js` the pictures of your posts.
- `src/x/` handles X. `routes.js` decides what stays open, and `bridge.js` is the only place that knows how X's page is put together. If X changes something, start there.

OnlyWriter is an independent project and isn't affiliated with X.

## License

[MIT](LICENSE)
