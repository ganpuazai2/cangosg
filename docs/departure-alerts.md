# CanGo departure alerts

Choose Departure alerts on Home or Set alert on a stop. Select a bus, walk time and spare time. Send a test notification schedules a separate push through the worker. Switch apps after tapping it. The test expires after two minutes and will not replace a commute. Under Departure alerts, choose This trip or Weekdays. Weekday times are the start of a monitoring window in Singapore time. Windows last up to an hour and end on the departure alert. The next weekday window is then scheduled. Changing Focus settings does not change an existing background alert until you replace it. Use the alert chip on Home to manage or cancel it before clearing site data.

Alert while open is a one-trip option using in-page text, audio and vibration where supported. Keep Focus visible. Changing service, walk time or margin ends it. No push subscription is required.

Background mode requires browser permission. On iPhone or iPad, install the app on the Home Screen and open it from there. The app requests permission only when you enable background alerts. Notifications can reveal your bus and stop on the lock screen. The worker uses the stop code, service, timing preferences and browser subscription. It does not receive your device GPS position.

## Local preview

Use Node 24, run npm ci and node scripts/preview.mjs, and open http://127.0.0.1:8745/ on that computer. A single local worker checks every 25 seconds. Keep the computer awake and the process running. Browser push may be unavailable in some local environments. Local keys and subscriptions stay in .local-push outside the web root. Keep this folder private and out of release archives. Local alerts do not migrate to the production origin.

## Ride mode

Select a route, tap “I’m taking this route”, then start Ride mode. Once the server reports a worker heartbeat, supported devices show “Enable trip alerts”. The server schedules a reminder around two minutes before each estimated transfer or final transit stop. The reminders use the timetable or adjusted journey estimate available when armed. They cannot detect boarding, route changes or the exact stop in the background. Check the vehicle signs before alighting. Already passed estimates expire. One active journey per browser can coexist with a separate one-off or weekday departure reminder. Trip notifications are available in English, Simplified Chinese, Malay and Tamil.

The server receives a push subscription, language, transit line, alighting stop and time for up to eight legs within four hours. It receives no GPS fixes or walking addresses. The device keeps a job reference so a reopened app can still cancel. Use Cancel trip alerts to stop delivery. End ride also requests cancellation for the current ride. Check connectivity and retry if cancellation is unconfirmed. Stop names may be visible on a lock screen.

## One-time activation on the project owner's computer

Use the existing Vercel account for gpz1/cangosg, a dedicated free Upstash Redis database and a free cron-job.org account. Keep the provider values on your own computer. No need to post them in chat or commit them to Git.

1. In the project directory run `npx.cmd vercel login` on Windows or `npx vercel login` on macOS and Linux and complete the Vercel prompt.
2. Run `npm.cmd run setup:alerts` on Windows or `npm run setup:alerts` on macOS and Linux after the new code is deployed. Enter the cron-job.org API key in the hidden terminal prompt. The setup detects an existing Vercel Marketplace Upstash Redis connection. If none is linked, it first prompts for the Upstash REST URL and REST token. The script uses the locally cached Vercel CLI, generates a stable production VAPID pair and a scheduler secret, creates one disabled job, sets production environment variables, redeploys, then enables that job and waits for a heartbeat.
3. If setup was interrupted, inspect the project settings and scheduler dashboard. The script refuses to replace existing settings. If all six variables were added, redeploy and enable the matching job. Otherwise finish the missing settings manually as below, keeping the scheduler authorization value consistent. Do not enable a duplicate scheduler.
4. On a phone, enable notifications and try a test with the app closed. Then test a short trip and cancellation. Production delivery still depends on browser permissions, connectivity, power settings and the push provider.

## Production

The existing Vercel deployment and LTA arrivals API are used. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for a private Upstash Redis instance, VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY from a stable Web Push VAPID pair, VAPID_SUBJECT to a contact URL or mailto contact, and CRON_SECRET to a private random scheduler credential. Use the hosting dashboard's environment settings. Keep the private values off the client. The local preview auto-generates a separate development pair.

Deploy the project including the new dependencies and API files. The deployment does not automatically create paid resources. Schedule an authenticated GET to /api/departures?tick=1 once per minute with the Authorization header set to Bearer followed by a space and CRON_SECRET's value. For Vercel Pro with built-in cron, the alternative is to add the following top-level property to vercel.json and redeploy. Vercel supplies the authorization header for scheduled calls when CRON_SECRET is configured.

    "crons": [{ "path": "/api/departures", "schedule": "* * * * *" }]

Use only one scheduler. The worker sets a three-minute heartbeat. A public GET to /api/departures should report scheduled true before enabling a subscription. An inactive worker blocks new background registrations. Monitor the worker's checked, sent and failed counts. Delivery timing is approximate. The worker checks up to 300 due records per invocation and shares one arrival lookup per stop within a batch. Size and test capacity before a wider rollout.

## Verification

Run node --test scripts/*.test.mjs. Then opt in on a physical test device and check arrival, notification tap, replacement and cancellation with the page closed. Check delivery with the screen locked. The browser and OS decide delivery, including battery and Focus restrictions. An alert is based on predicted arrivals, not vehicle identity or proof of boarding. After the departure notification the one-off alert ends. A later bus estimate is included when available.


## Estimate for 200 riders

Run `node scripts/commute-model.mjs` for a deterministic estimate. It exercises the queue logic with a mock Redis adapter, simulated arrival times and an in-memory push sink. It does not measure actual latency, quota enforcement or provider acceptance.

The model covers 30 days with 22 commuting weekdays, 200 riders and two separately armed one-off trips each weekday. The recurring option supports one daily weekday window per device. Each trip gets two pushes. The model assumes two status reads after registration, four riders per stop and a production scheduler every minute. It counts the database heartbeat and queue read even when no trips are due. Multi-key reads replace per-device polling. A generous allowance for lock operations is included.

For 15 minutes of monitoring per trip, staggered over an hour, the estimate is 369,012 Redis commands and 129,000 alert-related server requests before ordinary app use. A 200-rider simultaneous wave is also tested. Command estimates exclude other database clients, retries, test notifications, extra changes, unrelated traffic, and real-world data gaps. Actual server invocations depend on cache hits. This is a planning scenario, not a guarantee. Monitor provider usage and push errors during launch.
