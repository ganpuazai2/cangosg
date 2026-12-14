# CanGo SG commuter preview

Run `node scripts/preview.mjs` from the project directory and open http://127.0.0.1:8745/ on the same computer. Node 18 or newer is required. The preview binds only to the loopback address. Its transit requests go to the existing public CanGo SG endpoints, including any locations supplied to the planner. Local API credentials are unnecessary for the preview.

## Try it

1. Search for Bishan or 53231 on Home. Open the stop and save it with the star.
2. Tap a countdown to set a personal walk time. Return to Automatic to use distance estimates when location is available.
3. Plan a bus trip. Choose 1, 3 or 5 minutes of spare time. This setting also affects Home departure hints. Save the journey and reopen it from Home or Favourites.
4. Compare the selected route's timetable against its estimated connections. Start Ride mode for step progress.

## Calculation boundaries

The planner uses the selected route's stop codes and service numbers. It combines fresh arrival predictions with planned walking and leg durations. A later prediction is preferred when the earliest option leaves less than the selected margin. Rail departures are timetable estimates. A missing match or a short prediction horizon can leave a connection uncertain. The margin does not reroute the trip or re-rank other options.

A custom Home walk time applies to that stop's Home card. Planner walks follow the route provider's estimates. Saved journeys store endpoints and the transport preference on this device. A current-location origin is resolved again when opening the shortcut. On-screen reminders need the page visible. Background push requires the worker described in departure-alerts.md.

## Checks

Run `node --test scripts/connections.test.mjs`. Browser checks cover simulated GPS near Bishan, manual stop lookup, map sizing, saved journeys, departure margins, ride mode and offline stop search. Real-world onboard GPS and accuracy of arrival forecasts have not been field tested.

## Focus mode

Choose Focus on a Home stop, open a stop and choose Focus mode, or tap an arrival and choose Start Focus mode. Select a service in the horizontal list. A previously selected service or pinned service takes priority. The first visit otherwise prefers a reachable live prediction.

Set a walking time if GPS is unavailable. Walk and extra time changes inside Focus apply to this session. The clock subtracts both from a monitored bus prediction, checks for fresh data every 25 seconds while visible and pauses on missing, old, unstable or offline data. The feed has no vehicle ID, so matching refreshed predictions uses a two-minute tolerance. Keep the page visible. Screen wake is best effort and no locked-screen alert is promised.

Run both timing test suites with node --test scripts/connections.test.mjs scripts/focus.test.mjs.
