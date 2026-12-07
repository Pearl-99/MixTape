# Mixtape

Mixtape turns a set of Spotify tracks, personal notes, and a photograph into a digital music gift. Guests choose a CD jewel case, cassette, vinyl sleeve, or ribbon-wrapped box. Recipients open the gift before exploring its songs. A separate private link lets its creator return on another device.

## Run locally

Use Node.js 24 LTS, npm, and a MongoDB Atlas cluster. Run the following from the project root.

```sh
npm ci
```

If `backend/.env` does not exist, copy `backend/.env.example` to that path. Keep your existing file when updating.

1. Create a cluster in Atlas. In Database Access, create a database user with the `readWrite` role on `mixtape`. Add your computer’s public IP in Network Access.
2. Choose **Connect → Drivers → Node.js** and copy your Atlas connection string. Both `mongodb+srv://` and standard `mongodb://` formats work. If your network refuses DNS SRV queries (`querySrv ECONNREFUSED`), use the complete standard URI supplied by Atlas, including its host list, ports and connection options. Each seed must be an Atlas hostname under `mongodb.net`. Mixtape enables verified TLS for both formats. Substitute the database user and its percent-encoded password. Put `mixtape` before the query string, or leave the database path empty to use that default.
3. Paste the completed string into `MONGODB_URI` in the ignored `backend/.env`. The API checks the connection and indexes before listening. Example shape: `mongodb+srv://DB_USER:ENCODED_PASSWORD@CLUSTER.mongodb.net/mixtape?retryWrites=true&w=majority`.
4. To retain previously created gifts, restore the existing `mixtapes` collection into the destination database before switching traffic. Preserve the documents including slugs, token hashes, password hashes and cover references. Changing the URI alone does not copy data. [Connect to Atlas](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

```sh
npm run dev
```

Open [the development app](http://127.0.0.1:5173). Vite forwards requests under `/api` to Express on port 4000. Explore the [sample gift](http://127.0.0.1:5173/sample) or create one with a Spotify track link. The sample is available immediately.

## Service configuration

| Server variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Atlas SRV or standard connection string required in every environment. Default database is mixtape. |
| `PORT` | Express listener, default 4000. |
| `PUBLIC_ORIGIN` | Exact browser origin, such as `https://mixtape.example.com`. Production requires HTTPS. |
| `NODE_ENV` | Set to `production` at deployment. |
| `TRUST_PROXY_HOPS` | Number of trusted reverse proxies between the client and Express. Defaults to zero. |
| `CLOUDINARY_URL` | Optional Cloudinary environment URL for authenticated cover uploads. |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Backend credentials for catalog search and metadata. |
| `SPOTIFY_MARKET` | ISO two-letter catalog search market. Defaults to US. |
| `TEST_MONGODB_URI` | Optional MongoDB connection used by the integration suite. Set in the test process environment and use database name `mixtape_test`. |

**Spotify.** Guests can paste a track link, URI or ID. Credentials enable backend catalog search. oEmbed can supply missing titles and thumbnails. A valid track remains usable when either metadata service is unavailable. Opening a gift starts an ordered listening session in Spotify’s official embedded player. Each **Play song** button plays that track on its own. [Spotify oEmbed reference](https://developer.spotify.com/documentation/embeds/reference/oembed)

**Cover photographs.** The browser accepts JPG, PNG, and WebP images up to 5 MB and resizes them before submission. The server decodes and validates the image, checks its dimensions and format, removes metadata, and writes a normalized WebP. With Cloudinary configured, uploads use authenticated delivery and the backend issues time-limited signed URLs to authorized readers. Without Cloudinary, MongoDB stores the optimized cover along with the gift. A failed Cloudinary upload returns an error and retains the creator’s form for retry.

## Deploy with MongoDB Atlas

1. Create an Atlas database user with access to the application database and permit the application host’s outbound IP. Put the Atlas connection string with the selected database name into the host’s `MONGODB_URI` secret.
2. Deploy the repository to a Node-capable host that supports a long-running Express process and outbound MongoDB connections. Use `npm ci --include=dev && npm run build` as the build command and `npm start` as the start command. Express serves the Vite build and API from one origin. The root Dockerfile provides a multi-stage alternative.
3. Set `NODE_ENV=production` and `PUBLIC_ORIGIN` to the deployed HTTPS origin. Terminate TLS at the host’s reverse proxy, forward the original HTTPS scheme, and set `TRUST_PROXY_HOPS` to match the actual trusted proxy topology. The origin server should accept traffic only from that proxy. Redirect public HTTP traffic to HTTPS at the edge.
4. Set optional integration secrets in the server environment. Open `/api/health` through HTTPS and verify that `data.ready` is true. Then create a gift and open the public link in another browser.

The included rate limiters use process memory. Run a single Express instance with this configuration. Use a shared limiter store before scaling across instances. Set proxy and host access logs to redact private editing paths, authorization headers and request bodies. Keep database backups and cloud service credentials in the deployment environment.

## Routes

| Browser path | Experience |
| --- | --- |
| `/` | Landing page, style gallery, and sample entry |
| `/create` | Five-step guest creation wizard |
| `/sample` | Interactive example gift |
| `/m/:slug` | View or unlock a gift |
| `/edit/:token` | Edit or delete with the private link |
| `/success` | Share, copy or download the QR code and save the editing link |

The success screen receives the links in navigation state. Save the private editing URL before closing the tab. It works across devices and is unrecoverable if lost. The protected public link prompts for the gift password.

| Method and API path | Result |
| --- | --- |
| `POST /api/mixtapes` | Creates a gift and returns public and private relative paths once |
| `GET /api/mixtapes/:slug` | Returns recipient fields or a content-free password prompt |
| `POST /api/mixtapes/:slug/verify-password` | Verifies the password and returns the gift |
| `GET /api/mixtapes/edit/:token` | Returns editable data and its revision |
| `PUT /api/mixtapes/edit/:token` | Validates and saves an update using the supplied revision |
| `DELETE /api/mixtapes/edit/:token` | Deletes the gift using the supplied revision |
| `GET /api/tracks/:id` | Retrieves credential-optional Spotify metadata |
| `GET /api/spotify/search?q=...` | Searches Spotify’s catalog on the server |
| `GET /api/health` | Reports MongoDB readiness |

Successful API responses wrap results in `data`. Errors include a user-facing `message`. Mixtapes contain one to fifteen track entries. Ordinary adds reject duplicates. The explicit repeat action preserves intentional copies and their separate notes. Updates preserve the cover when `coverImage` is omitted and remove it when supplied as an empty string. Keeping password protection enabled with an omitted password preserves the existing hash.

## Ownership and privacy

The backend generates independent 128-bit share slugs and 256-bit edit tokens with a cryptographic random generator. MongoDB stores a SHA-256 digest of the edit token and a salted scrypt hash of any password. Recipient responses use an explicit field allowlist. Protected GET requests return HTTP 401 before returning the cover, dedication or songs.

Mutation and password routes enforce rate limits. Backend validation bounds strings, checks Spotify IDs and track URLs, verifies upload content, and rejects unknown fields. Optimistic revision checks protect concurrent edits and stale deletes. The server sets no-store headers on API responses, a restrictive content security policy and a no-referrer policy.

## Verification

For database-backed tests, set `TEST_MONGODB_URI` in the test process environment to either Atlas URI format with database path `/mixtape_test`. Grant the test user read/write access there. The suite removes records created in that run. Without this variable, the database tests are reported as skipped and independent tests still run.

```sh
npm test
npm run test:frontend
npm run test:seo
```

The SEO check builds the production site and tests its HTML, response headers, sitemap, robots rules, and social assets. Only the homepage, creation studio, and public sample are prerendered. The public origin in `shared/seo.mjs`, `frontend/public/sitemap.xml`, and `frontend/public/robots.txt` should match the site's canonical domain.

With the app running and Chrome installed, run the browser suite.

```sh
npm run test:e2e
```

The browser suite creates temporary gifts and removes them using their private links. It covers guest creation, cross-browser editing, QR and editing-link downloads, password entry, deletion, four gift-opening animations, and layout widths from 320 to 1440 pixels. Set `TEST_BASE_URL` for a different test instance or `BROWSER_CHANNEL` for another installed Chromium channel. Point it at a development or staging deployment.

## Spotify integration

### Enable full catalog search

1. Create or open your app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard). Select Web API if prompted. Development mode requires active Premium on the app owner's account.
2. Copy the Client ID and Client Secret from Settings into the backend environment variables listed above. Set `SPOTIFY_MARKET` to the desired two-letter country code. The server requests an app token using Client Credentials. The flow uses no redirect or listener permissions. If the dashboard requires a URI during registration, use an HTTPS URL under your control or the literal loopback development URL; the app never calls it.
3. Restart the API. Open the Songs step and search for a title outside the three-song sample. Confirm title, artist and album, then add the result. A 401 suggests invalid credentials, a 403 can indicate restricted app access, and a 429 indicates rate or quota limits. Check the dashboard before launching catalog search for a broad audience. [Client Credentials](https://developer.spotify.com/documentation/web-api/tutorials/client-credentials-flow) · [Spotify quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes)

### Playback and deployment limits

Guest playback uses the official Spotify iFrame API. Opening the gift loads one widget for the first valid track after the animation. **Skip opening** reveals the gift quietly. The Songs and Preview steps in the studio also offer a format-specific control for the whole collection and an individual play button for each song. Selecting a single song replaces the active queue and stops at the end of that song. Playback updates advance the widget to the next track in gift order. The widget handles audio, account eligibility and regional availability. A listener can pause in the widget, skip a track, or replay a finished queue. A browser can require a tap inside the widget. Spotify can offer only a short highlight when full playback is unavailable. [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api) · [Embed troubleshooting](https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting)

The widget loads on a listener’s request, after the gift animation. It retains Spotify’s own controls and encrypted-media permission. Its separate HTML document at `/api/spotify/player` has the script permissions needed by the official SDK. The gift and editor retain their restrictive script policy. The player uses Spotify’s widget under its noncommercial terms. Spotify controls the available playback and cookies. The application never obtains standalone preview clips. Check the Widget Terms before changing the commercial use of the product. [Widget Terms](https://developer.spotify.com/documentation/embeds/terms) · [Developer Policy](https://developer.spotify.com/policy)

## Source layout

- `frontend/src` contains the landing page, creation wizard, shared physical gift artwork, recipient experience and sharing controls.
- `frontend/public/art` contains the optimized hero artwork and paper texture. Fonts are bundled locally.
- `backend/src` contains the Express application, Mongoose model, input validation, ownership logic, Spotify metadata integration and image processing.
- `backend/test` contains MongoDB-backed API integration tests.
- `e2e` contains the Playwright browser tests.

The [hero artwork](frontend/public/art/mixtape-hero.webp) was made with the built-in ImageGen tool. The art direction called for a square, overhead photographic scrapbook collage on warm ivory paper, with a raspberry cassette marked “for you ♡”, an iridescent CD, a taped sunset photo and a ribbon-wrapped gift.

