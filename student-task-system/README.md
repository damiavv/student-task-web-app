# Calm Planner — secure student task planner

SSE3308 Web Application Development, UPM.

A serverless planner where each student manages their own assignments, quizzes, labs and exams.
The browser **reads** its own tasks straight from Firestore so updates appear live, but it **never writes** to Firestore.
Every create, update, toggle and delete goes through a **callable Cloud Function**, which checks who is calling,
validates the input and confirms the caller owns the task.

| Phone (375px) | Tablet landscape (1180px) |
|---|---|
| ![Phone dashboard](docs/screenshots/phone-dashboard.png) | ![Tablet dashboard](docs/screenshots/tablet-dashboard.png) |

| Desktop (1440px) | Desktop, dark mode |
|---|---|
| ![Desktop dashboard](docs/screenshots/desktop-dashboard.png) | ![Dark mode](docs/screenshots/desktop-dark-dashboard.png) |

| Edit sheet (phone) | Board (tablet) |
|---|---|
| ![Task sheet](docs/screenshots/phone-sheet.png) | ![Board](docs/screenshots/tablet-board.png) |

## Features

- Register, log in, log out and reset your password (email and password). Routes inside `/app` are protected.
- A dashboard with a greeting, stat cards (Total, Completed, Pending, Overdue), a progress ring, and Overdue, Today, This week and Later sections.
- A task list with search, filters (subject, type, priority, status) and sorting (due date, priority, newest).
- A task sheet for adding and editing: description, due date and time, priority, type, subject, estimated time, and subtasks with a progress bar.
- A calendar: a month grid on tablet and desktop, an agenda list on phones.
- A board with To do, In progress and Done columns. Drag a card, or use its "Move to" menu on touch screens.
- Colour-coded due labels ("Due in 2 days", "Overdue by 1 day"), a banner for anything due within 24 hours, and optional browser notifications.
- A focus timer (25 minutes on, 5 off) that can be attached to a task. Finished sessions are logged with `logStudySession`.
- A weekly overview on the Profile page: tasks completed, study minutes, streak, and a daily bar chart.
- Light and dark mode (follows the system by default), a responsive layout, and 44px touch targets.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, lucide-react, self-hosted fonts (Fraunces, Plus Jakarta Sans) |
| Auth | Firebase Authentication (email and password) |
| Database | Cloud Firestore, `asia-southeast2` (Jakarta) |
| Backend | Cloud Functions 2nd gen, callable (`onCall`), Node 24, zod validation, `asia-southeast2` |
| Hosting | Firebase Hosting, with security headers and CSP |
| Abuse protection | App Check (reCAPTCHA Enterprise) and per-user rate limits |
| Tests | Vitest, `@firebase/rules-unit-testing`, Firebase Emulator Suite |

## Project structure

```
.
├── firebase.json            # hosting (+ security headers), functions, firestore, emulators
├── firestore.rules          # read-own-data only; all client writes denied
├── firestore.indexes.json   # ownerId + dueDate composite index
├── package.json             # root scripts: emulators, test, seed, deploy
├── web/                     # React app
│   ├── .env.example
│   └── src/
│       ├── firebase.js          # init, App Check, emulator switch, region asia-southeast2
│       ├── context/             # Auth, Tasks (onSnapshot), Theme, Toast, TaskSheet, Focus
│       ├── routes/ProtectedRoute.jsx
│       ├── pages/               # Landing, Login, Register, ForgotPassword, Dashboard, Tasks, Calendar, Board, Profile
│       ├── components/          # AppShell, TaskSheet, TaskItem, FocusTimer, ui primitives …
│       ├── hooks/useTasks.js
│       └── lib/                 # api (callables), validation, dates, listeners, demoConsole
├── functions/src/
│   ├── index.js             # the callable functions
│   ├── validation.js        # zod schemas (.strict())
│   └── rateLimit.js         # 30 writes/min, 500 tasks per user
├── tests/
│   ├── rules.test.js        # Security Rules tests
│   └── functions.test.js    # ownership / validation / rate-limit tests against the functions emulator
└── scripts/seed.mjs         # two demo students (emulator only)
```

## Prerequisites

- **Node.js 24** (the functions runtime is Node 24, which Firebase supports; Node 20 is past end-of-life).
- **Java 11 or newer**, needed by the Firestore emulator.
- **Firebase CLI**: `npm i -g firebase-tools`, then `firebase login`.
- A Firebase project on the **Blaze plan** (Cloud Functions require it), with Firestore created in `asia-southeast2`.

## Local setup (Emulator Suite)

Development runs entirely against local emulators. You don't need a real project, and nothing touches live data.

```bash
# 1. Install everything (root tools, web app, functions)
npm run setup

# 2. Terminal 1: start the Auth, Firestore and Functions emulators (UI at http://localhost:4000)
npm run emulators

# 3. Terminal 2: create two demo students with sample tasks (emulator only)
npm run seed
#    studentA@test.com / password123
#    studentB@test.com / password123

# 4. Terminal 3: start the web app at http://localhost:5173
npm run dev
```

The emulators use the project ID `demo-planner`. Firebase treats `demo-*` projects as offline-only, so they can never reach real services.
In dev mode, `web/src/firebase.js` connects to the emulators automatically. No `.env` is needed for local work.

### Tests

```bash
npm test              # starts the emulators, runs the rules tests and the functions tests (30 tests)
npm run test:rules    # Security Rules tests only
npm run lint          # oxlint (web) + eslint (functions)
```

## Environment variables

Copy `web/.env.example` to `web/.env` (git-ignored) before building for production:

| Variable | Purpose |
|---|---|
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Firebase web config (Console → Project settings → Your apps). Public by design, but kept out of git anyway. |
| `VITE_RECAPTCHA_SITE_KEY` | reCAPTCHA Enterprise site key for App Check. |
| `VITE_APPCHECK_DEBUG_TOKEN` | Optional. A registered debug token for running `npm run dev` against the live project. |
| `VITE_USE_EMULATORS` | `true` (default) uses the emulators in dev. Set it to `false` to run dev against the live project. |

Never create or commit service-account keys. `.gitignore` blocks `.env*` (except `.env.example`) and `*-firebase-adminsdk-*.json`.

## Deployment

One-time console setup:

1. **Authentication → Sign-in method:** enable *Email/Password*. Under *Settings → Password policy*, require at least 8 characters, including a letter and a number.
2. **App Check** (reCAPTCHA Enterprise, which Firebase now uses instead of classic reCAPTCHA v3):
   1. In Google Cloud Console, open **reCAPTCHA** (under Security / Fraud Defense) for this project. Enable the API if asked.
   2. Create a **website** key, score-based, with no checkbox challenge. Add the domains `task-planner-aa0f2.web.app`, `task-planner-aa0f2.firebaseapp.com` and `localhost`.
   3. Put the key ID (the site key) in `VITE_RECAPTCHA_SITE_KEY` in `web/.env`.
   4. In Firebase Console → **App Check** → **Apps**, choose **reCAPTCHA Enterprise** for the web app and paste the same site key. No secret key is needed.
   5. Leave App Check enforcement for Firestore and Auth off. The Cloud Functions enforce it in code (`enforceAppCheck: true`).

   Register App Check **before** deploying the functions, or every call will be rejected.
3. Create `web/.env` from `web/.env.example`.

Then deploy:

```bash
firebase deploy --only firestore:rules,firestore:indexes,functions,hosting
# same as: npm run deploy
```

Hosting builds the web app first (`predeploy`) and serves `web/dist`. The functions' `predeploy` step runs the linter.

## How Authentication, Firestore and Cloud Functions work together

```
                ┌──────────────────────────── Browser (React) ────────────────────────────┐
                │                                                                          │
 1. sign in ───▶│ Firebase Auth SDK ──▶ ID token (uid)                                     │
                │                                                                          │
 2. read  ◀─────│ onSnapshot(query(tasks, where('ownerId','==',uid)))  ◀── live updates ──┐ │
                │                                                                       │ │
 3. write ─────▶│ httpsCallable('createTask' | 'updateTask' | 'toggleTask' | …)         │ │
                └────────────┬──────────────────────────────────────────────────────────┼─┘
                             │ HTTPS + ID token + App Check token                       │
                             ▼                                                          │
                ┌──── Cloud Function (asia-southeast2) ────┐                            │
                │ a. request.auth?  else unauthenticated    │                            │
                │ b. zod .strict() validation, trim, limits │                            │
                │ c. rate limit (rateLimits/{uid}, tx)      │                            │
                │ d. task.ownerId === uid?  else not-found  │                            │
                │ e. write whitelisted fields, ownerId=uid, │                            │
                │    server timestamps (Admin SDK)          │                            │
                └────────────┬──────────────────────────────┘                            │
                             ▼                                                          │
                ┌──── Cloud Firestore (asia-southeast2) ───┐                            │
                │ Security Rules: read only if               │ ── change pushed ──────────┘
                │ resource.data.ownerId == request.auth.uid │
                │ all client writes: denied                 │
                └───────────────────────────────────────────┘
```

1. **Authentication** signs the student in and gives the browser an ID token containing their `uid`.
2. **Firestore** serves reads directly to the browser. The dashboard subscribes with `onSnapshot` to tasks where `ownerId == uid`.
   The Security Rules check every document against the signed-in user, so a query without that filter, or one asking for someone else's tasks, is rejected outright.
3. **Cloud Functions** handle every change. The callable SDK sends the ID token automatically, and the function reads the verified `request.auth.uid`.
   It validates the input, checks that the caller owns the task, and writes with the Admin SDK. The Admin SDK bypasses Rules, which is why client writes can be fully denied.
4. Firestore then pushes the change back to the browser through the open `onSnapshot` listener, so the UI updates live without a refresh.

## Security measures (mapped to the rubric)

| Rubric | Measure | Where |
|---|---|---|
| **Authentication (2)** | Email/password register, login, logout, password reset | `web/src/context/AuthContext.jsx` |
| | Protected routes: `/app/*` redirects to `/login` when signed out | `web/src/routes/ProtectedRoute.jsx` |
| | Generic login error ("Email or password is incorrect"); password reset always shows "if an account exists…" | `AuthContext.jsx`, `pages/ForgotPassword.jsx` |
| | Logout unsubscribes every Firestore listener and clears local state | `lib/listeners.js`, `AuthContext.jsx` |
| **Firestore + real-time (2)** | One `onSnapshot` query filtered by `ownerId == uid`, shared by all pages | `web/src/context/TasksContext.jsx` |
| **Cloud Functions (3)** | Callable `createTask`, `updateTask`, `toggleTask`, `deleteTask`, `toggleSubtask`, `logStudySession`, `ensureProfile` | `functions/src/index.js` |
| **Security (2)** | Auth check in every function (`secureCall` wrapper) | `functions/src/index.js` |
| | Ownership check: a missing task and someone else's task both give the same `not-found` error, so task IDs can't be probed | `getOwnedTask()` in `functions/src/index.js` |
| | Strict zod schemas: unknown keys (e.g. `ownerId`) rejected, strings trimmed, control characters stripped, lengths and enums enforced, due dates within 5 years, task IDs match `^[A-Za-z0-9_-]{1,128}$` | `functions/src/validation.js` |
| | `ownerId` and timestamps are only ever set on the server | `functions/src/index.js` |
| | Rate limits: 30 writes/minute per user, 500 tasks per user, kept in `rateLimits/{uid}` and checked in a transaction | `functions/src/rateLimit.js` |
| | Errors return safe messages only; details are logged server-side with `logger.error` | `secureCall()` |
| | Security Rules: read own tasks and profile only, all client writes denied, everything else (incl. `rateLimits`) denied | `firestore.rules` |
| | Rules tests (14) and functions tests (16) run against the emulators | `tests/` |
| | App Check (reCAPTCHA Enterprise) enforced on every function in production | `web/src/firebase.js`, `CALLABLE_OPTIONS` |
| | No XSS: user text is rendered only as React text, with no `dangerouslySetInnerHTML` (blocked by a lint rule) and no auto-linking | `web/.oxlintrc.json` |
| | Hosting headers: strict CSP (`default-src 'self'`, no `unsafe-eval`, `frame-ancestors 'none'`, `object-src 'none'`), HSTS, `nosniff`, Referrer-Policy, Permissions-Policy | `firebase.json` |
| | Fonts self-hosted, so the CSP needs no Google Fonts CDN; the theme script is an external file, so there is no inline script | `web/src/main.jsx`, `web/public/theme-init.js` |
| | Secrets kept out of git; no service-account keys used | `.gitignore` |
| | `npm audit`: no high or critical issues in `web/` or `functions/` | — |
| **UI (1)** | Responsive: bottom tabs and bottom sheet on phones, collapsible burgundy sidebar on tablets, sidebar plus "Today" panel on desktop. Dark mode, WCAG AA contrast, reduced-motion support, 44px touch targets | `web/src/components/AppShell.jsx`, `styles/index.css` |

## Two-account demo script

Run it with the emulators (`npm run emulators`, `npm run dev`) or against the deployed site.

1. **Register Student A**, add 3 tasks, tick one off, delete one. Each change appears instantly (that's `onSnapshot`).
2. Open an **incognito window** and register **Student B**. Their dashboard is empty. Add a task.
3. Show that A can't see B's task and B can't see A's.
4. In **A's browser console**, try to read every task without the owner filter:
   ```js
   await planner.getDocs(planner.collection(planner.db, 'tasks'))
   // FirebaseError: Missing or insufficient permissions  (permission-denied)
   ```
5. Try a direct write, and a direct delete of A's own task:
   ```js
   await planner.addDoc(planner.collection(planner.db, 'tasks'), { ownerId: planner.uid(), title: 'hack' })
   // permission-denied
   const mine = await planner.getDocs(planner.query(planner.collection(planner.db, 'tasks'), planner.where('ownerId', '==', planner.uid())))
   await planner.deleteDoc(mine.docs[0].ref)
   // permission-denied: even the owner can't write directly
   ```
6. Copy one of **B's task IDs** (Emulator UI at `http://localhost:4000/firestore`, or Firebase Console → Firestore), then call the function as A:
   ```js
   await planner.call('deleteTask', { taskId: '<B task id>' })
   // FirebaseError: Task not found.  (functions/not-found)
   ```
7. Show `firestore.rules` and the ownership check in `getOwnedTask()` in `functions/src/index.js`.
8. Explain the flow: Auth issues an ID token → the callable function verifies it (`request.auth.uid`) → validates the input and checks ownership → writes with the Admin SDK → `onSnapshot` pushes the change to the UI. The Rules guard every direct read.

`window.planner` is a small console helper (`web/src/lib/demoConsole.js`). It grants nothing new: anyone can load the Firebase SDK with the public web config. That is exactly why security has to live in the Rules and the Functions.
