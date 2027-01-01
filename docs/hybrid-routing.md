# CanGo hybrid routing

For a manual **All** search, /api/route?compare=1 asks OneMap for TRANSIT, RAIL and BUS concurrently. Train and Bus requests use their respective modes. A complete All result can serve tab switches for 45 seconds. The first three ranked choices appear immediately. Show more routes reveals the rest.

## Progressive results

Manual searches that allow rail opt into progress=1. The route function streams an initial JSON line after the OneMap comparison, then a second line with a verified alternative or null. The browser keeps the first result if the stream stops early. Older clients, empty results and bus-only searches still use ordinary JSON.

The optional check runs within the same HTTP request. It can still add two upstream calls and extend function execution. The initial batch still waits for each requested mode to settle. A new best choice is offered in the planner footer. Only accepting the offer changes the visible order and opens its steps. Changing the search invalidates pending offers.

## Rail timetable

The Vercel build runs `node scripts/build-rail.mjs` after the stop build. It uses the existing server-side LTA_ACCOUNT_KEY for [LTA's GTFSScheduleTrain endpoint](https://datamall.lta.gov.sg/content/dam/datamall/datasets/LTA_DataMall_API_User_Guide.pdf). For local testing, supply a GTFS Schedule ZIP as the first argument. The build writes a compressed, ignored api/_rail.gz and prints the number of train patterns. Restart the local server after rebuilding. Refresh the schedule by rebuilding when LTA changes the feed. This adds no scheduled job.

A failed download or invalid timetable writes an empty cache. When a static schedule is unavailable, expired or yields no new pivot, RAPTOR can still use timed rail stops from the current OneMap results. This smaller network cannot discover trains outside those results. Neither the signed download URL nor the key is stored in the timetable.

## Candidate validation

The planner uses OneMap's station access and exit times, searches up to four boardings within a four-hour window and considers Singapore service days, including after-midnight trains. It searches backwards for Arrive by. A five-minute minimum change is used for discovery, increased for longer published station transfer times. Frequency-based departures are approximate.

For at most one new interchange, two additional OneMap rail searches verify the connection. Both halves must meet at the same station, include a routed transfer walk, fit the walking budget and allow at least five minutes between trains. The timetable itself never supplies a displayed journey. A failed check leaves existing routes intact. The specific Outram Park check remains available when no other pivot was proposed.

Bus and mixed itineraries still come from OneMap. Bus live arrivals apply to selected-route connection checks. The app does not ingest train trip updates or guarantee a fastest route. A complete OneMap outage still prevents new door-to-door searches.

## Checks

Run `node --test scripts/*.test.mjs`. The ZIP in scripts/raptor.test.mjs uses synthetic times. Verify the build log reports train patterns before treating a deployment as having the full feed. Check Jurong East to Potong Pasir and the reverse, plus a bus-only search, before releasing a new schedule.
