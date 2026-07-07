# Credit Bot - Auto Course Registration

Automates course registration on `daotao.vnuk.udn.vn`.

## Setup

```bash
npm install
```

Configure `.env`:

```
STUDENT_ID=23020020
STUDENT_PASSWORD=15072005
REGISTRATION_TIME=09:00        # optional, start watching at this time
TARGET_COURSES=CS301,CS401     # optional, comma-separated course codes
TELEGRAM_BOT_TOKEN=...         # optional, for Telegram alerts
TELEGRAM_CHAT_ID=...           # optional
```

## Usage

```bash
# Run the full pipeline (login -> watch -> register)
npx tsx index.ts

# Login only (save session for later)
npx tsx scripts/login.ts

# Test if saved session is still valid
npx tsx scripts/test-session.ts
```

## Structure

```
├── config/         # config.json - base URL, polling settings, defaults
├── services/       # auth, course scraping, registration logic
├── scheduler/      # timer (wait until window) + polling (scan & register)
├── notifier/       # Telegram bot alerts
├── utils/          # logger, retry, cookie/session helpers
├── scripts/        # login and test-session standalone scripts
└── session/        # saved browser session (storageState.json)
```