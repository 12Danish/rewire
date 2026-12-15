# rewire.

**The art of thinking.**
*In a world full of artificial intelligence, rediscover your own.*

<img src="apps/mobile/assets/images/icon.png" alt="Noodle, the rewire. mascot" width="120">

rewire. is a mobile app of short thinking games that help people rely less on AI. Players follow a journey map, earn stars and XP, and see how six thinking skills change over time. One payment unlocks everything: *"Pay once. Think for life."*

**Contents:** [The app](#the-app) · [System diagrams](#system-diagrams) · [Directory structure](#directory-structure) · [Download and run](#download-and-run) · [Tests](#tests) · [Skill scores](#how-skill-scores-are-calculated) · [Deploy](#deploy-the-api) · [Android APK](#build-the-android-apk) · [Contribute](#contribute) · [Documentation](#documentation)

## The app

| Stage | Game | What you do | Access | Status |
|---|---|---|---|---|
| 1 | circuit. | Rotate tiles to connect power to the bulb | Free | Playable |
| 2 | echo. | Watch a path light up, then trace it from memory | Free | Playable |
| 3 | impulse. | Coming later | Lifetime Pro | Preview only |
| 4 | Steelman. | Coming later | Lifetime Pro | Preview only |
| 5 | Consequences. | Coming later | Lifetime Pro | Preview only |

- **Play first:** the first game needs no account. Signing in afterwards uses a 6-digit email code, with no password.
- **Progress:** stars, XP, daily streaks, achievements and six skill scores.
- **Lifetime Pro:** one $29 payment through Stripe. It runs in **test mode**, so no real money is taken.

| Part | Built with |
|---|---|
| Mobile app | Expo SDK 58, React Native, TypeScript, Expo Router, Reanimated 4, Zustand |
| API | FastAPI, async SQLAlchemy, Alembic, Stripe Checkout |
| Database | PostgreSQL, hosted on Neon |

## System diagrams

Select a diagram to open it full size. Editable SVG copies are in [docs/system-diagrams](docs/system-diagrams/README.md).

### User journey

[![User journey: intro, circuit., sign in, four questions, journey map, echo., Lifetime Pro, stages 3 to 5](docs/system-diagrams/user-journey.png)](docs/system-diagrams/user-journey.png)

### System architecture

Games run on the phone. The API checks the submitted moves and works out the score, so results can't simply be made up.

[![System architecture: mobile app, API, database, Brevo and Stripe](docs/system-diagrams/system-architecture.png)](docs/system-diagrams/system-architecture.png)

### Database

[![Database: users and the tables linked to it](docs/system-diagrams/database.png)](docs/system-diagrams/database.png)

### Saving offline

[![Saving offline: results are stored on the phone, sent to the API and retried later](docs/system-diagrams/offline-saving.png)](docs/system-diagrams/offline-saving.png)

## Directory structure

```text
rewire/
├── apps/
│   ├── mobile/            The phone app
│   └── api/               The backend
├── docs/
│   ├── system-diagrams/       The diagrams above
│   ├── implementation-plans/  Plans for each feature
│   ├── audit/                 Security and performance reviews
│   ├── BLUEPRINT.md           Original product plan
│   └── BRAND_DESIGN_SYSTEM.md Colours, type and layout rules
├── scripts/               Helper for exposing a local API to a phone
├── docker-compose.yml     Local database
├── AGENTS.md              Rules for AI coding agents
└── COLLABORATOR.md        How to contribute
```

**Mobile app**

```text
apps/mobile/
├── app/                   Screens; each file is a route
│   ├── welcome/           Intro and first game, before sign-in
│   ├── (auth)/            Email and code
│   ├── (onboarding)/      Opening questions
│   ├── (main)/            Journey map and stats
│   ├── exercise/          Plays a stage
│   └── paywall.tsx        Lifetime Pro
├── assets/                Images and sounds
├── src/
│   ├── api/               Calls to the backend
│   ├── components/        Shared buttons, text and cards
│   ├── features/          Intro, journey map and stats
│   ├── games/             circuit., echo. and shared game code
│   ├── illustrations/     Noodle and artwork
│   ├── lib/               Storage, sound and haptics
│   ├── store/             App state and offline saving
│   └── theme/             Colours, spacing and type
├── app.json               App name, icon and Expo settings
└── eas.json               APK build settings
```

**API**

```text
apps/api/
├── app/
│   ├── main.py            Starts the API
│   ├── core/              Settings, database, email and security
│   ├── models/            Database tables
│   ├── routers/           auth, onboarding, progress and billing
│   ├── schemas/           Request and response shapes
│   └── services/          Game checks, scoring, streaks, achievements
├── alembic/versions/      Database migrations
├── tests/
└── requirements.txt
```

## Download and run

You need [Git](https://git-scm.com), [Node](https://nodejs.org) 22.13 or later (an LTS version), [Python](https://www.python.org) 3.12, [Docker](https://www.docker.com), and the Expo Go app on your phone.

**1. Download the code**

```bash
git clone https://github.com/12Danish/rewire.git
cd rewire
```

**2. Start the database and API**

```bash
docker compose up -d postgres
cd apps/api
python3.12 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000/health`. It should show `"db":"connected"`.

In `apps/api/.env`, add your own `SMTP_*` details to receive sign-in codes, and your Stripe **test** keys to try payments. The first game works without either.

**3. Start the app**, in a second terminal from the `rewire` folder:

```bash
cd apps/mobile
npm ci
cp .env.example .env
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` to match where you run the app, then restart Expo:

| Running on | Address |
|---|---|
| Web browser or iOS simulator | `http://localhost:8000` |
| Android emulator | `http://10.0.2.2:8000` |
| Your phone | `http://<your computer's network address>:8000` |

On a phone, scan the QR code with Expo Go while on the same Wi-Fi. For a browser, press `w`. If the phone can't connect, try `npx expo start --tunnel`; the API address must still be reachable from the phone.

Everything starting with `EXPO_PUBLIC_` is visible in the app, so never put secrets there.

## Tests

With the local database running and migrations applied, from the `rewire` folder:

```bash
(cd apps/api && source .venv/bin/activate && python -m unittest discover -s tests -t .)
(cd apps/mobile && npm run typecheck)
```

API tests refuse to run against a hosted database and never send real email. Set `TEST_DATABASE_URL` to use a different local database.

## How skill scores are calculated

The Stats page scores six skills from 0 to 100. Each score is a weighted average of your **starting point** and your **best result in every game that trains that skill**:

```text
         0.45 × start  +  Σ (weight × difficulty × result)
score = ──────────────────────────────────────────────────
              0.45  +  Σ (weight × difficulty)
```

**Result** is your best stars ÷ 3 × 100, so 3 stars is 100 and 1 star is about 33. Replays count only when they beat your best.

**Start** comes from the opening questions. It begins at 54 and adds two adjustments, kept between 28 and 68:

| How often do you use AI? | | Facing a blank page? | |
|---|---:|---|---:|
| Almost everything | −16 | Instant prompt | −10 |
| Several times a day | −10 | Ask for an outline | −6 |
| A few times a week | −4 | Rough notes first | 0 |
| Rarely | +4 | I write it myself | +6 |

The skills you call rustiest start 8 points lower: *spotting weak reasoning* lowers Focus and Critical Thinking, *step-by-step deduction* lowers Reasoning and Problem Solving, and *original synthesis* lowers Creativity. Anyone who hasn't answered yet starts at 42.

**Weight** is how much a game trains each skill, and **difficulty** makes harder games count for more:

| Game | Difficulty | Reasoning | Problem Solving | Focus | Memory | Critical Thinking | Creativity |
|---|---:|---:|---:|---:|---:|---:|---:|
| circuit. | 1.00 | 0.25 | 0.35 | 0.10 | 0.20 | 0 | 0.10 |
| echo. | 1.25 | 0.15 | 0.10 | 0.30 | 0.45 | 0 | 0 |
| impulse. | 1.50 | 0.10 | 0.35 | 0 | 0 | 0.20 | 0.35 |
| Steelman. | 1.75 | 0.20 | 0 | 0.15 | 0 | 0.50 | 0.15 |
| Consequences. | 1.75 | 0.25 | 0.35 | 0 | 0 | 0.25 | 0.15 |

**Example:** you start at 38 and earn 3 stars in both circuit. and echo. Your Memory score is (0.45 × 38 + 0.20 × 100 + 0.5625 × 100) ÷ (0.45 + 0.20 + 0.5625) = **77**.

Good to know:

- The 0.45 is how much the starting point counts. It matters less with each game you complete, so one good game can't push a skill to 100.
- A skill no completed game has trained is marked **Starting point**. Critical Thinking stays there for now, because only stages 3–5 train it and they aren't playable yet.
- **Since start** compares with your starting point. **This week** compares with your scores at the end of last week.
- A first result below your starting point can lower a score. Replaying a game never does.

The weights are our own design choices, not clinically tested. The scores show progress in rewire. and are not an IQ test or medical assessment. The code is in `apps/api/app/services/scoring.py` and `cognitive_catalog.py`.

## Deploy the API

The API runs on FastAPI Cloud with a Neon Postgres database. From `apps/api`:

```bash
pip install "fastapi[standard]"
fastapi login
fastapi deploy --app-id <your-app-id>
curl https://<your-api>/health      # expect "db":"connected"
```

Set these in the host's environment settings, never in the repository:

| Setting | Notes |
|---|---|
| `APP_ENV`, `DEBUG` | `production` and `false` |
| `DATABASE_URL` | Postgres URL; `?sslmode=require` is supported |
| `JWT_SECRET_KEY` | Random, at least 32 characters; changing it signs everyone out |
| `FRONTEND_URL` | The public HTTPS address of the API, used by checkout return pages |
| `CORS_ORIGINS` | JSON list of allowed websites |
| `SMTP_*` or `RESEND_API_KEY`, `EMAIL_FROM` | Sends sign-in codes |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Webhook address: `https://<your-api>/billing/webhook` |

The API refuses to start in production with a weak key or debug mode on. Migrations don't run automatically: back up the database and run `alembic upgrade head` before deploying code that needs a new one.

## Build the Android APK

```bash
cd apps/mobile
npx eas-cli build -p android --profile preview
```

Expo builds it in the cloud and gives you a link to install it on your phone. The API address comes from `apps/mobile/eas.json`.

## Contribute

- [COLLABORATOR.md](COLLABORATOR.md): how to set up, make a change and open a pull request
- [AGENTS.md](AGENTS.md): rules for AI coding agents working in this repository

## Documentation

- [System diagrams](docs/system-diagrams/README.md)
- [Implementation plans](docs/implementation-plans/README.md)
- [Product blueprint](docs/BLUEPRINT.md): the original plan, so some details differ from the app today
- [Brand and design system](docs/BRAND_DESIGN_SYSTEM.md)
- [Pre-release audit](docs/audit/PRE_RELEASE_AUDIT.md): the state before the security and performance fixes
