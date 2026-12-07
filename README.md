# Quiz Battle Arena (QBA)

A browser based classroom quiz game. A host creates and edits quiz sets, opens a room, and shares a short code or QR link. Students join with nicknames and move through a shared real time Survival Quiz match. The Node service validates movement, answer zones, health, hazards, timers, and tournament outcomes.

## Current implementation

The repository contains a complete first playable slice:

- Vite, vanilla JavaScript ES modules, Phaser arena rendering, and responsive desktop/mobile controls.
- Express, Socket.IO, SQLite, password hashing, opaque host sessions, per-room authorization, rate limits, and server-authoritative match simulation.
- Persistent host accounts, quiz sets, question rows, tournament records, snapshots, brackets, attempts, and results.
- Quiz editing, question reordering, 2–4 answer choices, per-question timing/damage/rewards, explanations, optional image references, preview, duplication, deletion, JSON/CSV/Excel import, and JSON export.
- An editable 30-question seed quiz is stored in `db/seed-data.json` and copied to a new host account.
- Real room codes, public join links, generated QR images, live lobby updates, host roster controls, host reattachment to live rooms, projector views, random single-elimination pairing, automatic byes, match progression, and reconnect grace periods.
- Survival Quiz with private correct answers, per-player answer-zone arrangements, 0.75 second answer confirmation, a server clock, chaser monsters, warning spike traps, educational/arcade health rules, dash, and shield ability.
- Separate educational ranking and tournament placement, analytics, CSV results export, reduced motion/high contrast/text size preferences, and an automated Socket.IO integration test.

Only **Survival Quiz** is playable. Robot Duel, Quiz Royale, Co-op Boss Battle, the larger enemy roster, destructible objects, power-up drops, practice/review modes, manual matchmaking, third place match, and load testing are not implemented. The eight character choices are cosmetic selections; the first arena uses one original vector robot design. Image references are shown on the question panel but are loaded by player browsers from their URL or embedded data. Active matches live in server memory and are interrupted by a service restart; the next server start marks saved lobby and active tournament records as interrupted. Quiz sets and completed results persist.

## Requirements

- Node.js 20 or newer and npm.
- A compiler toolchain for `better-sqlite3` if a prebuilt binary is not available for your platform.
- A persistent writable directory for SQLite in production.

The dependency manifest and lockfile (`package.json` and `package-lock.json`) are checked in. Use `npm ci` for a reproducible install from the committed lockfile.

## Run locally

1. Install Node.js 20+ and npm.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env`, and set `SESSION_SECRET` to a unique random value (32 characters or longer). For a same-computer browser, keep `PUBLIC_BASE_URL=http://localhost:5173`.
4. Start the API and Socket.IO service:

   ```sh
   npm run server
   ```

5. In another terminal, start Vite:

   ```sh
   npm run dev
   ```

6. Open `http://localhost:5173`. Create a host account. The editable 30-question quiz is copied into the new account automatically.
7. To try real multiplayer locally, open the player join URL in a second browser or device. For a phone on the same Wi-Fi, set `PUBLIC_BASE_URL` to the computer’s LAN address on port `5173`, restart the API, and ensure the firewall allows port `5173`.
8. Run automated checks with `npm test`. The integration test launches a real local HTTP/Socket.IO server, creates a host and room, connects two independent sockets, checks that the correct answer stays private, and verifies server-applied movement.

For production-style local serving, run `npm run build` followed by `npm start`. Express serves `dist/` and the real-time backend from the same service.

Open **Practice vs bot** from the host dashboard to play three sample questions using the regular Survival arena on your own. Use it to try movement, dash, shield, hazards, and answer selection. Practice works on a local server or on the hosted build and runs in memory, outside tournament rankings.

## How to play Quiz Battle Arena

### Host a tournament

1. Sign in, open **New tournament**, and choose a **Question set**. Set **Players** to the room capacity and **Questions per match** to the number of regular questions in each duel.
2. Click **Create room & show QR**. Share the QR code, use **Copy room link**, or share the six-digit room code.
3. Check that everyone who plans to play is **online**. Remove any entries for people who will sit out, then click **Lock roster & start**. Follow the results under **Elimination rounds**.

### Join and play

1. Scan the QR code, open the invite link, or enter the six-digit code under **Join room** on the home page. Choose a nickname and robot, click **Join the lobby**, and wait for the host. Players can join without an account.
2. When **Move to answer** appears, use the on-screen joystick on a phone or the arrow keys or WASD on a computer. Move into the circle marked with your answer letter and stay there for **0.75 seconds** to lock it in. The game reveals the correct answer after the question.
3. If you win, click **Continue to bracket** and stay on the waiting screen. Your next duel opens automatically. If you are eliminated, you can click **Watch the tournament**.

### How the bracket works

Each round starts with a new random draw. The 1v1 duels run at the same time. When the number of remaining players is odd, one player is randomly given a **bye**, which means they skip that round and automatically advance. The tournament waits for all duels in the round to finish, then starts the next round after the configured break.

| Players at the start | Round 1 | Round 2 | Final |
| --- | --- | --- | --- |
| **6** | 3 duels → 3 winners | 1 duel + 1 random bye → 2 finalists | 1 duel → champion |
| **7** | 3 duels + 1 random bye → 4 advance | 2 duels → 2 finalists | 1 duel → champion |

The duel winner is determined by survival, then correct answers, then remaining health. If both players survive with the same number of correct answers and the same health, the game can add extra questions. The final screen names the **Arena Champion** and shows the classroom ranking.

### Prompt for an AI image generator

```text
Create one portrait infographic titled “Quiz Battle Arena — How to Play” for students and teachers. Use a clean dark background, bright cyan and violet accents, friendly robot icons, and large, high-contrast English text. Make it easy to read on a phone or classroom projector.

At the top, show three numbered panels:
1. “Create a room” — A teacher selects a quiz and shares a QR code, invite link, or six-digit room code. Represent the QR with a decorative square icon.
2. “Join the lobby” — A student opens the invite, chooses a nickname and robot, and waits for the host to start.
3. “Move to answer” — A robot stands inside a lettered answer circle for 0.75 seconds. Show a phone joystick and keyboard arrows.

Below, show two compact tournament diagrams with arrows and one trophy at the end of each:
“6 players” → “3 simultaneous duels” → “1 duel + 1 random bye” → “Final” → “Champion”
“7 players” → “3 simultaneous duels + 1 random bye” → “2 simultaneous duels” → “Final” → “Champion”

Add a short caption: “A bye means you skip one round and automatically advance.” Place the bye in Round 2 for six players and in Round 1 for seven. Give the labels and arrows enough space to read at a glance.
```

## Cómo jugar un torneo de seis personas

| Ronda | Qué ocurre |
| --- | --- |
| 1 | El juego sortea tres parejas. Los tres duelos 1 contra 1 se juegan al mismo tiempo y avanzan sus ganadores. |
| 2 | El juego vuelve a sortear. Dos de los tres ganadores se enfrentan y el tercero recibe un pase directo a la final. |
| Final | El ganador de la ronda 2 se enfrenta a quien recibió el pase. Quien gana este duelo es el campeón. |

Se juegan cinco duelos en total. La siguiente ronda se inicia automáticamente cuando terminan todos los duelos de la ronda y transcurre la pausa configurada. Cada duelo comienza con la vida completa.

### Anfitrión

1. Inicia sesión y abre **New tournament**. Elige un cuestionario en **Question set**. Para limitar la sala a seis personas, escribe **6** en **Players**. **Questions per match** empieza en tres.
2. Pulsa **Create room & show QR**. Comparte el QR, el enlace de **Copy room link** o el código de seis dígitos.
3. Confirma que los seis nombres aparezcan como **online**. Si queda un nombre que no va a jugar, retíralo de la lista antes de iniciar. Pulsa **Lock roster & start** y sigue las rondas en **Elimination rounds**.

### Jugadores

1. Escanea el QR, abre el enlace o introduce el código en **Join room** desde la página de inicio. Elige un apodo y un robot, pulsa **Join the lobby** y espera al anfitrión. Puedes entrar sin cuenta.
2. Cuando aparezca **Move to answer**, usa las flechas, WASD o el joystick táctil. Lleva tu robot a la letra de tu respuesta y permanece dentro del círculo **0,75 segundos** para confirmarla.
3. Si ganas, pulsa **Continue to bracket** y espera ahí. El siguiente duelo se abre automáticamente, incluso si recibiste el pase directo. Si quedas fuera, puedes pulsar **Watch the tournament** para seguir los duelos.

El duelo se decide primero por supervivencia, después por aciertos y luego por vida restante. Si ambos siguen vivos y empatan en aciertos y vida, el juego puede añadir hasta tres preguntas de desempate. En modo **Educational**, las trampas y los enemigos pueden quitarte vida hasta dejarte con un punto. La pantalla final muestra al **Arena Champion** y el podio académico.

## Database and migrations

SQLite opens at `DATABASE_PATH`, defaulting to `./data/qba.sqlite`. On startup, the service applies numbered SQL migrations from `db/migrations/` and inserts the seed quiz template if it is not present. `npm run db:seed` can apply the initial migration and seed template explicitly.

The host session token is random and only its HMAC digest is stored. Production startup now requires an explicitly configured `SESSION_SECRET` of at least 32 characters and rejects the known development and example placeholders before opening SQLite. Development and test environments retain the local fallback. Set a unique random production secret; the Render blueprint requests a generated value, but the deployed setting still needs to be checked. Host registration is open by default so the first administrator can register. After creating the host account, set `ALLOW_REGISTRATION=false` and redeploy.

## GitHub setup

Create an empty GitHub repository, then from this project directory:

```sh
git init
git add .
git commit -m "Build Quiz Battle Arena core"
git branch -M main
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the repository URL with the empty repository you created. Do not commit `.env`, database files, host credentials, or service secrets.

## Railway alternative (not the current production target)

The repository includes `Dockerfile` and `railway.json`. Railway builds one Node service, serves the Vite build and Socket.IO from it, binds `0.0.0.0:$PORT`, and checks `/api/health`.

1. Push the project to GitHub.
2. In Railway, create a project from the GitHub repository and deploy its service.
3. Add a Railway volume to the service and mount it at `/app/data`.
4. Set these service variables:

   ```text
   NODE_ENV=production
   HOST=0.0.0.0
   DATABASE_PATH=/app/data/qba.sqlite
   SESSION_SECRET=<a unique random value with at least 32 characters>
   PUBLIC_BASE_URL=https://<your-generated-domain>
   ALLOW_REGISTRATION=true
   ```

   Generate a secret locally with `openssl rand -base64 48` or use Railway’s secret generator. Set `PUBLIC_BASE_URL` to the HTTPS domain assigned to this service, without a trailing slash. The generated domain is available from the Railway service networking settings.
5. Generate a public HTTPS domain and redeploy after setting `PUBLIC_BASE_URL`. Confirm `/api/health` returns `{"ok":true,...}`.
6. Register the initial host account, then change `ALLOW_REGISTRATION` to `false` and redeploy.
7. Create a quiz or edit the seeded quiz, open a room, and scan its QR code from phones on separate networks.

Railway volumes are attached to a service at runtime; data written during image builds is not persisted. Keep the service at one replica because active tournament state is held in that Node process and SQLite is on one volume. Railway plan and volume costs depend on the current account and usage; check the provider’s current pricing before deployment.

## Render production target

`render.yaml` defines a Docker web service, `/api/health` check, generated session secret, and a 1 GB disk mounted at `/var/data`. For an existing Render service, verify that `SESSION_SECRET` is present in its Environment settings before deploying; add it there if missing. The production server exits before opening SQLite if the value is absent or a known placeholder. Keep the same secret across deployments to preserve sessions. Set `PUBLIC_BASE_URL` to the final `https://<service>.onrender.com` URL in the Render dashboard. The service uses `DATABASE_PATH=/var/data/qba.sqlite`.

Render persistent disks are available on paid services, so this SQLite configuration is not a persistent free-tier deployment. A disk-backed Render service also runs one instance, which matches QBA’s in-memory active-match model. Check current Render plan and disk pricing before creating the service.

## Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP and Socket.IO port | `3000` |
| `HOST` | Bind address | `0.0.0.0` |
| `PUBLIC_BASE_URL` | Absolute URL used for QR codes and share links | Request URL fallback |
| `SESSION_SECRET` | HMAC key for opaque host/player session tokens | Development-only fallback; required in production |
| `DATABASE_PATH` | SQLite database file | `./data/qba.sqlite` |
| `ALLOW_REGISTRATION` | Permit new host accounts | `true` |
| `NODE_ENV` | Enables secure cookies and production checks | unset |

Do not scale this service to multiple independent instances. There is no distributed room registry, shared session routing, or persistent active-match recovery yet.

## Data and privacy

Students do not provide emails or accounts. Their nickname, selected character, question attempts, and tournament results are saved with the host’s tournament. Hosts can export results as CSV. Quiz edits after a tournament starts do not change that tournament’s frozen question snapshot. Closed and abandoned room state is cleaned from memory; saved quiz records and completed results remain in SQLite.

## Latest verification

Local tournament verification on 2026-12-07 used baseline `f0b1e0e` and temporary SQLite.

- `node test/display-settings.test.js`: passed, 1/1.
- `node test/config.test.js`: passed, 5/5, including missing/blank/short/placeholder rejection and startup rejection before SQLite creation.
- `node test/core.test.js`: passed, 7 tests.
- `npm run build`: passed, 41 modules; Vite reports a 1.93 MB minified JavaScript chunk (486 KB gzip), above its 500 kB warning threshold.
- `npm test` passed 16/16 with local loopback access, including a complete six-player tournament.
- Headless Chromium verified room creation, QR rendering, entry by link and room code, the waiting screen, the bye, and the same champion on all seven pages.
- Physical QR scanning, Render gameplay and concurrent load remain unverified.

## Troubleshooting

- `GET /api/me` returning `401` while logged out is expected. If it persists after sign-in, check the `qba_session` cookie; changing `SESSION_SECRET` invalidates sessions, so sign in again.
- `POST /api/auth/register` returning `409` means that email already has an account; use the sign-in tab.
- A `500` includes a reference ID in the response and browser message. Search the Render service logs for that ID to find the server-side stack trace. Do not share passwords, session cookies, or `SESSION_SECRET` when sharing logs.
