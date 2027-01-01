# CanGo SG

**Can I catch this bus if I leave now?** CanGo SG combines Singapore bus arrivals with your walk to the stop and the extra time you want to spare. Plan a trip by bus or MRT, check traffic along the way and get a reminder when it's time to leave.

[Open CanGo SG](https://cangosg.vercel.app/) &middot; [What's new](CHANGELOG.md) &middot; [How alerts work](docs/departure-alerts.md)

<p>
  <img src="docs/screenshots/commute.png" width="23%" alt="Home with the festive Singapore skyline, MRT status and a traffic advisory">
  <img src="docs/screenshots/bishan.png" width="23%" alt="Bishan Station bus arrivals, approaching buses and Focus mode">
  <img src="docs/screenshots/planner.png" width="23%" alt="Trip planner with Bus + MRT, Bus only and MRT only choices">
  <img src="docs/screenshots/alerts.png" width="23%" alt="Departure alert example for bus 156 with a four-minute walk">
</p>

*Captured on 14 December 2026. Traffic and arrivals reflect that moment. The departure alert shows an example.*

## Try a commute

1. **Find a stop.** Search for `53231` to open Bishan Station without sharing your location. Check which buses are approaching, then pin a service or save the stop.
2. **Decide when to leave.** Open **Focus mode**, pick a bus and set your walk time. Add 1, 3 or 5 minutes of spare time. The countdown pauses when predictions are unreliable or out of date.
3. **Plan the whole trip.** Open **Where to?** and choose **All**, **Bus** or **Train** (MRT). Tap **Show steps** to see the walking, riding and waiting breakdown. Compare the planned connection with the bus you could catch after walking or transferring. Rail times are estimates.
4. **Save the journey.** Reopen it from Home or Favourites with your transport preference intact. You can also opt into shortcuts for repeat trips.

## How the hybrid planner works

The [routing notes](docs/hybrid-routing.md) cover timetable setup, comparison limits and fallback behaviour.

## Alerts while you travel

| Alert | What to expect |
| --- | --- |
| Departure | Set a one-off or weekday reminder. Aim for a heads-up about five minutes before leaving and another when it's time to go. |
| Transfer and alighting | In Ride mode, enable trip alerts for reminders about two minutes before estimated transfers and your final transit stop. |
| Alert while open | Keep Focus visible for an on-screen reminder without a push subscription. |

Background alerts require notification permission and a supported device. On iPhone, add CanGo SG to your Home Screen and open it there. You can send a test from **Departure alerts**. Delivery timing depends on the device and network. Trip reminders use the journey estimate when you enable them and do not track your GPS in the background.

## Around Singapore

- **Traffic and rail.** Browse LTA incident reports and road sign messages below MRT status. Check the feed time, open a report on the map and compare potential delays on a route.
- **Live boards.** Check crowding, bus type and accessibility. Unstable arrival estimates can appear as a range. Previously saved timings may be visible offline.
- **Language and display.** Core commuter screens support English, Simplified Chinese, Malay and Tamil. Choose light or dark mode, larger text and optional festive skyline animations.
- **Installable and ad-free.** Use CanGo SG in your browser or add it to your phone's Home Screen.

## Built with
- Plain HTML, CSS and JavaScript: no framework, fast to load
- [Leaflet](https://leafletjs.com/) maps with [OneMap](https://www.onemap.gov.sg/) tiles
- Serverless API on [Vercel](https://vercel.com/) that keeps the API keys off the phone
- Data from [LTA DataMall](https://datamall.lta.gov.sg/) (bus arrivals, stops, MRT alerts, crowding, traffic), OneMap (search and routing) and data.gov.sg (weather)
- Built with help from Claude (Anthropic)


## Explore the project

- [Commuter preview and calculation notes](docs/commuter-preview.md)
- [Departure and journey notifications](docs/departure-alerts.md)
- [Release history](CHANGELOG.md)

The app lives in `public/`, the serverless functions in `api/` and the automated checks in `scripts/`.

> The code is public so you can see what I'm building. It is **not** open source: all rights reserved (see [`LICENSE`](LICENSE)).
