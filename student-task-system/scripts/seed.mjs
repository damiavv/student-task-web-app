// Seeds two demo students with a few tasks each — EMULATOR ONLY.
// Start the emulators first (`npm run emulators`), then run `npm run seed` in another terminal.
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";

const PROJECT_ID = "demo-planner";

// Point the Admin SDK at the emulators. With these set it can never reach a live project,
// and "demo-*" project IDs are refused by real Firebase anyway.
process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error("Refusing to seed: emulator hosts are not set.");
  process.exit(1);
}

initializeApp({ projectId: PROJECT_ID });
const auth = getAuth();
const db = getFirestore();

const DAY = 24 * 60 * 60 * 1000;
const at = (days, hour = 23, minute = 59) => {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, minute, 0, 0);
  return Timestamp.fromDate(d);
};
const sub = (id, text, done = false) => ({ id, text, done });

const students = [
  {
    email: "studentA@test.com",
    password: "password123",
    displayName: "Aisyah",
    tasks: [
      {
        title: "Lab 4: React state and effects",
        subject: "SSE3308",
        type: "lab",
        priority: "high",
        status: "in_progress",
        dueDate: at(1, 17, 0),
        estimatedMinutes: 120,
        description: "Build the counter and fetch examples. Submit the GitHub link on PutraBLAST.",
        subtasks: [sub("s1", "Counter component", true), sub("s2", "useEffect fetch demo"), sub("s3", "Write README")],
      },
      {
        title: "Database normalisation quiz",
        subject: "SSE3301",
        type: "quiz",
        priority: "medium",
        status: "todo",
        dueDate: at(3, 10, 0),
        estimatedMinutes: 45,
      },
      {
        title: "Software requirements report — draft",
        subject: "SSE3304",
        type: "assignment",
        priority: "high",
        status: "todo",
        dueDate: at(-1),
        estimatedMinutes: 240,
        description: "Chapters 1–3. Group of four.",
      },
      {
        title: "Read chapter 6: Testing strategies",
        subject: "SSE3304",
        type: "reading",
        priority: "low",
        status: "done",
        dueDate: at(-2),
        estimatedMinutes: 60,
      },
      {
        title: "Final project proposal",
        subject: "SSE3308",
        type: "project",
        priority: "medium",
        status: "todo",
        dueDate: at(10),
        estimatedMinutes: 180,
        subtasks: [sub("p1", "Pick a topic"), sub("p2", "Sketch wireframes"), sub("p3", "Write 1-page proposal")],
      },
    ],
  },
  {
    email: "studentB@test.com",
    password: "password123",
    displayName: "Brandon",
    tasks: [
      {
        title: "Operating systems mid-term",
        subject: "SKR3202",
        type: "exam",
        priority: "high",
        status: "todo",
        dueDate: at(6, 9, 0),
        estimatedMinutes: 300,
      },
      {
        title: "Networking lab report",
        subject: "SKR3201",
        type: "lab",
        priority: "medium",
        status: "done",
        dueDate: at(-3),
        estimatedMinutes: 90,
      },
      {
        title: "Practice past-year questions",
        subject: "SKR3202",
        type: "other",
        priority: "low",
        status: "todo",
        dueDate: null,
        estimatedMinutes: null,
      },
    ],
  },
];

async function upsertUser({ email, password, displayName }) {
  try {
    const existing = await auth.getUserByEmail(email);
    return existing.uid;
  } catch {
    const created = await auth.createUser({ email, password, displayName, emailVerified: true });
    return created.uid;
  }
}

for (const student of students) {
  const uid = await upsertUser(student);

  // Remove this student's old seeded tasks so re-running stays tidy.
  const old = await db.collection("tasks").where("ownerId", "==", uid).get();
  const batch = db.batch();
  old.forEach((d) => batch.delete(d.ref));

  batch.set(db.collection("users").doc(uid), {
    displayName: student.displayName,
    studyMinutesTotal: 50,
    dailyStudyMinutes: {},
    createdAt: FieldValue.serverTimestamp(),
  });

  for (const t of student.tasks) {
    const done = t.status === "done";
    batch.set(db.collection("tasks").doc(), {
      description: "",
      subtasks: [],
      ...t,
      ownerId: uid,
      completed: done,
      completedAt: done ? Timestamp.fromMillis(Date.now() - DAY) : null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
  await batch.commit();
  console.log(`Seeded ${student.email} (password: ${student.password}) with ${student.tasks.length} tasks`);
}

process.exit(0);
