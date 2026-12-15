# rewire.

**The art of thinking.**
*In a world full of artificial intelligence, rediscover your own.*

<img src="apps/mobile/assets/images/icon.png" alt="Noodle, the rewire. mascot" width="120">

rewire. is a mobile app of short thinking games that help people rely less on AI. Players move along a journey map, earn stars and XP, and can unlock everything with one payment: *"Pay once. Think for life."*

## User journey

1. A short intro, then the first game, **circuit.**, with no account needed.
2. Save your progress by signing in with a 6-digit email code.
3. Answer a few questions to find your starting point.
4. Follow the journey map to the second game, **echo.**
5. Unlock Lifetime Pro for a one-time $29.

| Stage | Game | Access | Status |
|---|---|---|---|
| 1 | circuit. | Free | Playable |
| 2 | echo. | Free | Playable |
| 3 | impulse. | Lifetime Pro | Preview only |
| 4 | Steelman. | Lifetime Pro | Preview only |
| 5 | Consequences. | Lifetime Pro | Preview only |

Payments use Stripe **test mode**, so no real money is taken.

## What's inside

- `apps/mobile`: Expo SDK 58, React Native, TypeScript, Expo Router, Reanimated 4, Zustand
- `apps/api`: FastAPI, async SQLAlchemy, PostgreSQL, Alembic, Stripe Checkout
- `docs`: product plan, design system, game plans and audits

Games run on the phone. The API checks the submitted moves and works out the score, so results can't simply be made up.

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

## Run it locally

You need Node 22 or later, Python 3.12 and Docker.

**API**

```bash
docker compose up -d postgres
cd apps/api
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then add your email and Stripe test settings
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Mobile app**, in a second terminal:

```bash
cd apps/mobile
npm ci
cp .env.example .env        # set EXPO_PUBLIC_API_URL
npx expo start --tunnel     # scan the QR code with Expo Go
```

On a real phone, `localhost` means the phone itself. Use your computer's network address or the deployed API instead. Everything starting with `EXPO_PUBLIC_` is visible in the app, so never put secrets there.

## Tests

```bash
cd apps/api && python -m unittest discover -s tests -t .
cd apps/mobile && npm run typecheck
```

API tests need the local Postgres above with migrations applied. They refuse to run against a hosted database and never send real email. Set `TEST_DATABASE_URL` to use a different local database.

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

## Documentation

- [Product blueprint](docs/BLUEPRINT.md): the original plan, so some details differ from the app today
- [Brand and design system](docs/BRAND_DESIGN_SYSTEM.md)
- [Pre-release audit](docs/audit/PRE_RELEASE_AUDIT.md): the state before the security and performance fixes
