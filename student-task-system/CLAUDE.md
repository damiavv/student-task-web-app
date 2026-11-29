# CLAUDE.md — Student Task Planner (SSE3308 Web Application Development)

Read this whole file before writing any code. It is the spec for this project.

## 1. What we are building

A secure, serverless **student planner** where each student manages their own assignments and tasks.
Course: SSE3308 Web Application Development, UPM. Worth 10 marks.

- **Frontend:** React (Vite) + Tailwind CSS
- **Backend:** Firebase Authentication, Cloud Firestore, Cloud Functions (2nd gen, callable), Firebase Hosting
- **Region:** `asia-southeast2` (Jakarta). Firestore is already created there (this cannot be changed). Deploy **all Cloud Functions to `asia-southeast2` too**, and initialise the client with `getFunctions(app, 'asia-southeast2')` so calls go to the right region.
- **Must work on phone, tablet (landscape) and laptop**

### Core rule of the architecture
> The browser may **read** its own tasks directly from Firestore (for real-time display).
> The browser may **never write** to Firestore directly. Every create / update / toggle / delete
> goes through a **callable Cloud Function** that checks the user and validates the input.

This is what the rubric is testing. Do not take shortcuts around it.

## 2. Rubric — every item must be clearly demonstrable

| Component | Marks | What must exist |
|---|---|---|
| Firebase Authentication | 2 | Register, login, logout (email + password). Protected routes. |
| Firestore + real-time display | 2 | Dashboard shows only the signed-in user's tasks, live via `onSnapshot`. |
| Cloud Functions | 3 | Callable `createTask`, `toggleTask`, `deleteTask` (plus `updateTask`). |
| Security | 2 | Auth check + UID ownership check in every function; Firestore Security Rules protect reads; input validation. |
| UI | 1 | Responsive layout, good usability. |

Submission also needs: source code + short `README.md` (setup + deployment), and a demo with **two accounts**
proving one user cannot see or modify the other's tasks.

## 3. Project structure

```
/
├── CLAUDE.md
├── README.md
├── firebase.json            # hosting, functions, firestore, emulators, security headers
├── .firebaserc
├── firestore.rules
├── firestore.indexes.json
├── .gitignore               # must ignore .env*, service account JSON, node_modules, dist
├── web/                     # React app (Vite)
│   ├── .env.example         # VITE_FIREBASE_* placeholders only — never real values committed
│   ├── src/
│   │   ├── firebase.js      # init app, auth, firestore, functions, App Check; emulator switch
│   │   ├── context/AuthContext.jsx
│   │   ├── routes/ProtectedRoute.jsx
│   │   ├── pages/           # Landing, Login, Register, Dashboard, Tasks, Calendar, Board, Profile
│   │   ├── components/
│   │   ├── hooks/useTasks.js  # onSnapshot query: where('ownerId','==',uid)
│   │   ├── lib/validation.js  # same limits as server (UX only, not security)
│   │   └── styles/
│   └── ...
├── functions/               # Cloud Functions (Node 20, TypeScript or JS)
│   ├── src/index.ts
│   ├── src/validation.ts    # zod schemas
│   └── src/rateLimit.ts
└── tests/
    └── rules.test.js        # @firebase/rules-unit-testing against the emulator
```

## 4. Data model (Firestore)

### `tasks/{taskId}`
| Field | Type | Set by | Notes |
|---|---|---|---|
| `ownerId` | string | **server only** = `request.auth.uid` | Never accepted from client input |
| `title` | string | client | trimmed, 1–120 chars |
| `description` | string | client | 0–1000 chars, plain text |
| `subject` | string | client | course code/name, 0–40 chars (e.g. "SSE3308") |
| `type` | enum | client | `assignment` `quiz` `exam` `project` `lab` `reading` `other` |
| `priority` | enum | client | `low` `medium` `high` |
| `status` | enum | client/server | `todo` `in_progress` `done` |
| `completed` | bool | server | derived from status |
| `dueDate` | timestamp \| null | client | ISO string in, converted server-side; reject dates > 5 years away |
| `estimatedMinutes` | number \| null | client | integer 0–1440 |
| `subtasks` | array | client | max 20 items `{id, text (1–120), done}` |
| `createdAt` `updatedAt` `completedAt` | timestamp | **server only** | `FieldValue.serverTimestamp()` |

### `users/{uid}`
`displayName` (1–50), `createdAt`, `studyMinutesTotal` (number). Created by a function on first login or by `onCall` `ensureProfile`.

### `rateLimits/{uid}` — server-only, no client access at all.

## 5. Cloud Functions (callable, `onCall` v2)

All functions:
1. Options: `{ region: 'asia-southeast2', enforceAppCheck: true, cors: [<hosting domains>, 'http://localhost:5173'] }`
2. `if (!request.auth) throw new HttpsError('unauthenticated', ...)`
3. Validate `request.data` with a **zod schema using `.strict()`** (unknown keys rejected). Trim strings, strip control characters, enforce lengths and enums.
4. Rate limit per UID (e.g. max 30 writes/minute, max 500 tasks per user) using `rateLimits/{uid}` in a transaction.
5. For operations on an existing task: read the doc, and if it does not exist **or** `ownerId !== request.auth.uid`, throw `not-found` (same error for both, so attackers cannot probe which IDs exist).
6. Write only whitelisted fields; set `ownerId` and timestamps on the server.
7. Return minimal data (`{ id }` or `{ ok: true }`). Never return stack traces; log details with `logger.error` server-side.

| Function | Input | Behaviour |
|---|---|---|
| `createTask` | task fields (no ownerId) | validate → add doc with `ownerId = auth.uid` |
| `updateTask` | `{ taskId, ...editableFields }` | ownership check → partial update of whitelisted fields |
| `toggleTask` | `{ taskId }` | ownership check → flip `completed`, set `status`, set/clear `completedAt` |
| `deleteTask` | `{ taskId }` | ownership check → delete |
| `toggleSubtask` | `{ taskId, subtaskId }` | ownership check → flip one subtask |
| `logStudySession` | `{ taskId?, minutes }` | 1–180 min, adds to `users/{uid}.studyMinutesTotal` |

`taskId` validation: string, 1–128 chars, matches `/^[A-Za-z0-9_-]+$/`.

## 6. Firestore Security Rules (`firestore.rules`)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function signedIn() { return request.auth != null; }

    match /tasks/{taskId} {
      allow read: if signedIn() && resource.data.ownerId == request.auth.uid;
      allow write: if false;            // all writes go through Cloud Functions (Admin SDK bypasses rules)
    }
    match /users/{uid} {
      allow read: if signedIn() && request.auth.uid == uid;
      allow write: if false;
    }
    match /{document=**} {
      allow read, write: if false;      // deny everything else, incl. rateLimits
    }
  }
}
```

The frontend query **must** include `where('ownerId', '==', user.uid)` or the rules will reject it. Add the composite index (`ownerId` + `dueDate`) to `firestore.indexes.json`.

### Rules tests (`tests/rules.test.js`)
Using the emulator and `@firebase/rules-unit-testing`, prove:
- unauthenticated user cannot read any task
- user A can read own task
- user A cannot read user B's task, and cannot list B's tasks
- no user can create/update/delete any task directly from the client
- nobody can read `rateLimits`

Also add a small functions test (or script) showing user A calling `deleteTask` / `toggleTask` with user B's taskId gets `not-found`.

## 7. Other security requirements (do all of these)

- **No XSS:** never use `dangerouslySetInnerHTML`. Render user text as plain text. Do not auto-link URLs.
- **Security headers** in `firebase.json` hosting config:
  - `Content-Security-Policy`: `default-src 'self'`; allow only the Firebase/Google endpoints actually needed (`*.googleapis.com`, `*.firebaseio.com`, `*.cloudfunctions.net`, `*.run.app`, reCAPTCHA domains for App Check); `frame-ancestors 'none'`; `object-src 'none'`; no `unsafe-eval`.
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (disable camera, mic, geolocation), `Strict-Transport-Security`.
- **Fonts self-hosted** via `@fontsource/*` (keeps CSP strict, no Google Fonts CDN).
- **App Check** with reCAPTCHA (v3 or Enterprise) in production; debug token in dev. Site key read from `VITE_RECAPTCHA_SITE_KEY`.
- **Auth UX hardening:** password min 8 chars with letter + number (client hint; real policy set in console), generic error message on login failure ("Email or password is incorrect") — never say which one was wrong. Password reset via `sendPasswordResetEmail` with a generic "if the account exists, an email was sent" message.
- **Secrets:** Firebase web config is public by design, but keep it in `.env` anyway. Never create, request, or commit service account keys. `.gitignore` must cover `.env*` (except `.env.example`) and `*-firebase-adminsdk-*.json`.
- **Dependencies:** run `npm audit` in `web/` and `functions/`; fix high/critical issues. Pin major versions.
- **Logout** clears local state and unsubscribes all Firestore listeners.
- Run everything against the **Firebase Emulator Suite** during development.

## 8. Design system — "calm planner" style (inspired by ugcplanner.com) in burgundy

Feel: clean, calm, polished, lots of whitespace, friendly tone. Not a copy of the reference site — borrow the *mood*, not its assets, logos or text.

### Colours (Tailwind `theme.extend.colors`)
```
burgundy: {
  50:  '#FBF1F4', 100: '#F5DCE4', 200: '#EBB8C9', 300: '#DA8AA6',
  400: '#C25A7E', 500: '#A3325A', 600: '#7D193C',  // ← brand primary #7D193C
  700: '#67142F', 800: '#510F25', 900: '#3A0A1A'
}
cream:   '#FDF9F5'   // page background (warm off-white)
ink:     '#2A1A1F'   // main text
muted:   '#7A6A6F'   // secondary text
```
- Primary buttons, active nav, checkboxes, progress: `burgundy-600`; hover `burgundy-700`.
- Soft surfaces/tags: `burgundy-50`/`100`. Status colours: done = muted green, overdue = warm red, due soon = amber — keep them desaturated so burgundy stays dominant.
- **Dark mode** (toggle in Profile, respect `prefers-color-scheme`): background `#1A1013`, cards `#251619`, primary lightened to `burgundy-400` for contrast.
- All text must meet WCAG AA contrast. Check it.

### Typography
- Headings: an elegant serif (e.g. `Fraunces` or `Instrument Serif`) with **italic burgundy emphasis on one key phrase** — e.g. "Your semester, in *one calm place*."
- Body/UI: clean sans (`Plus Jakarta Sans` or `Inter`).

### Components
- Cards: white (`#FFFFFF`) on cream, `rounded-2xl`, very soft shadow, 1px `burgundy-100` border.
- Pills/badges for subject, priority, type.
- Stat cards on dashboard: Total, Completed, Pending, Overdue (like the assignment mockup).
- Generous padding, 8px spacing scale, subtle 150–200ms transitions, `prefers-reduced-motion` respected.
- Icons: `lucide-react`.

### Pages
- **Landing page** (public): sticky top nav, centered hero with italic-emphasis headline and device mockup of the dashboard, 3–4 feature cards, "How it works" in 3 steps, FAQ, closing CTA, simple footer. All copy original.
- **Login / Register**: centered card on cream background.
- **App shell** (signed in): see responsive rules below.

### Responsive layout (match the assignment mockup)
- **Phone (< 768px):** top bar with app name + menu; content single column; **bottom tab bar** (Home, Add, Calendar, Profile); "Add Task" opens a bottom sheet.
- **Tablet landscape (768–1279px):** burgundy **left sidebar** (Dashboard, Tasks, Calendar, Board, Profile, Logout), collapsible to icons.
- **Desktop (≥ 1280px):** full sidebar + main area + optional right panel ("Today" / upcoming deadlines).
- Touch targets ≥ 44px. Test at 375px, 820×1180 landscape, 1440px.

## 9. Planner features (beyond the base requirements)

Build in this order — rubric items first, extras after.

1. **Dashboard:** greeting ("Hi, {name}"), stat cards, *Today*, *Due this week*, *Overdue*, overall progress ring.
2. **Task list** with search, filters (subject, type, priority, status) and sort (due date, priority, created).
3. **Task details / edit** sheet: description, due date + time, priority, type, subject, estimated time, **subtask checklist** with progress bar.
4. **Calendar view** (month on desktop/tablet, agenda list on phone) showing tasks on their due dates.
5. **Board view** (kanban): To do / In progress / Done. Moving a card calls `updateTask`.
6. **Due-date helpers:** colour-coded "Due in 2 days", "Overdue by 1 day"; in-app reminder banner for tasks due within 24h; optional browser notification (ask permission only when the user clicks "Enable reminders").
7. **Focus timer** (Pomodoro 25/5) attachable to a task; finished sessions call `logStudySession`.
8. **Weekly overview** on Profile: tasks completed this week, study minutes, completion streak.
9. **Subjects** auto-collected from tasks for quick filtering and colour tags.
10. Empty states with friendly copy, loading skeletons, toast messages for success/error.

Do **not** add features that weaken security (no task sharing, no public links, no file uploads) unless asked.

## 10. Development workflow

- Use the Emulator Suite (`firebase emulators:start`) — auth, firestore, functions, hosting. The web app connects to emulators when `import.meta.env.DEV`.
- Seed script creates two demo users (`studentA@test.com`, `studentB@test.com`) with a few tasks each, **in the emulator only**.
- After each feature: run the app, check phone/tablet/desktop widths, run rules tests.
- Keep commits small with clear messages.
- Never deploy, change billing, or touch the live Firebase project without the user saying so.

## 11. README.md must include

1. Overview + screenshots (phone, tablet, desktop)
2. Tech stack
3. Prerequisites (Node 20, Firebase CLI, Firebase project on Blaze plan for Functions)
4. Local setup with emulators, step by step
5. Environment variables (`web/.env.example`)
6. Deployment: `firebase deploy --only firestore:rules,firestore:indexes,functions,hosting`
7. **How Authentication, Firestore and Cloud Functions work together** (short diagram + explanation — needed for the demo)
8. Security measures list (map each to the rubric)
9. Two-account demo script (below)

## 12. Demo script (two accounts)

1. Register Student A, add 3 tasks, toggle one, delete one — show live update.
2. Open an incognito window, register Student B — dashboard is empty; add a task.
3. Show A cannot see B's task and vice versa.
4. In A's browser console, try `getDocs(collection(db,'tasks'))` without the owner filter → **permission denied**.
5. Try a direct `addDoc` / `deleteDoc` from the console → **permission denied**.
6. Call `deleteTask` with B's taskId while signed in as A → **not-found**.
7. Show `firestore.rules` and one function's ownership check in the code.
8. Explain the flow: Auth issues ID token → callable function verifies it (`request.auth.uid`) → function validates + checks ownership → writes with Admin SDK → `onSnapshot` pushes the change to the UI; Rules guard all direct reads.

## 13. Definition of done

- [ ] Register / login / logout / password reset work
- [ ] Dashboard shows only own tasks, live
- [ ] Create / edit / toggle / delete all via callable functions
- [ ] Rules deny all client writes and cross-user reads; tests pass
- [ ] Input validation on server with strict schemas; rate limiting on
- [ ] Security headers + CSP set; no console CSP errors
- [ ] App Check enabled (debug in dev)
- [ ] Looks right at 375px, tablet landscape, 1440px; dark mode works
- [ ] `npm audit` clean of high/critical
- [ ] README complete
