# Smart Production Monitor — Upgraded Build

Offline-first, plain HTML/CSS/JavaScript PWA. No build step, package installation, paid service, or account required.

## Included
- Dashboard with production-day cycle count, average cycle time, active machine count, logged-shift OA, and machine summary.
- Multi-machine stopwatch cycle-time capture with lap/record, stop, and discard.
- Machine master: add, edit, and delete machines; set line, product, part number, standard CT, and status.
- Hourly, shift, and daily cycle-time reports with filters and average-CT trend bars.
- OA, performance, quality, OEE, target achievement, and rejection calculations.
- Shift timing configuration, dark mode, cycle CSV, filtered report CSV, OEE CSV, JSON backup, and merge restore.
- IndexedDB local persistence and service-worker offline caching.

## Run locally
Open `index.html` through a local web server (service workers require localhost or HTTPS):
`python3 -m http.server 8000`
Then open `http://localhost:8000`.

## Install on Android
Host the folder on an HTTPS static host (for example GitHub Pages or Netlify), open the URL in Chrome, then choose **Install app** / **Add to Home screen**.

## Offline test
1. Open the hosted app while online and wait for it to finish loading.
2. Add a test machine or record a cycle.
3. Switch on airplane mode, close and reopen the installed app.
4. Confirm the app opens and the locally stored data remains.

## Tests
Run `node test.js`. The formula suite covers cycle-time statistics, shift assignment, production-day rollover, OA/OEE, validation boundaries, and target achievement.

## Calculation notes
- Average CT = sum of recorded cycle times / number of cycles.
- Variance = average actual CT − standard CT.
- Variance % = variance / standard CT × 100.
- Production day begins at Shift A start, keeping the overnight shift with the same production date.
- OA = operating time / (planned time − excluded time).
- Performance = ideal CT × total quantity / operating time.
- Quality = good quantity / total quantity.
- OEE = OA × Performance × Quality.
- Hourly report buckets use calendar time; shift and daily reports use production-day logic.

## Important data notes
- Records are stored in IndexedDB on this device/browser. There is no cloud sync or multi-device sharing.
- Export backups regularly. Clearing browser/site data can erase local records.
- Restore merges records by record ID and does not overwrite matching existing records.
- After changing cached app files, increment the cache name in `sw.js` so installed clients receive the update.
- Demo machine records are marked DEMO. Remove demo data from Settings when ready for live use.
