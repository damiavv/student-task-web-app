// Calls the real callable Cloud Functions running in the emulator, signed in as two different users.
// Run with `npm test` (starts the auth, firestore and functions emulators).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from "firebase/firestore";
import { connectFunctionsEmulator, getFunctions, httpsCallable } from "firebase/functions";

const PROJECT_ID = "demo-planner";
const REGION = "asia-southeast2";
const stamp = Date.now();

function makeClient(name) {
  const app = initializeApp({ apiKey: "demo-key", projectId: PROJECT_ID, appId: name }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const fns = getFunctions(app, REGION);
  connectFunctionsEmulator(fns, "127.0.0.1", 5001);
  const call = (fn, data) => httpsCallable(fns, fn)(data).then((r) => r.data);
  return { app, auth, db, call };
}

async function expectCode(promise, code) {
  await expect(promise).rejects.toMatchObject({ code: `functions/${code}` });
}

let A;
let B;
let G; // guest, never signs in
let taskOfA;

beforeAll(async () => {
  A = makeClient("studentA");
  B = makeClient("studentB");
  G = makeClient("guest");
  await createUserWithEmailAndPassword(A.auth, `a${stamp}@test.com`, "password123");
  await createUserWithEmailAndPassword(B.auth, `b${stamp}@test.com`, "password123");
  taskOfA = (await A.call("createTask", { title: "A's private assignment", subject: "SSE3308" })).id;
});

afterAll(async () => {
  await Promise.all([A, B, G].filter(Boolean).map((c) => deleteApp(c.app)));
});

describe("authentication", () => {
  it("rejects calls from signed-out users", async () => {
    await expectCode(G.call("createTask", { title: "x" }), "unauthenticated");
    await expectCode(G.call("deleteTask", { taskId: taskOfA }), "unauthenticated");
  });
});

describe("ownership: user B cannot touch user A's task", () => {
  it("deleteTask -> not-found", async () => {
    await expectCode(B.call("deleteTask", { taskId: taskOfA }), "not-found");
  });

  it("toggleTask -> not-found", async () => {
    await expectCode(B.call("toggleTask", { taskId: taskOfA }), "not-found");
  });

  it("updateTask -> not-found", async () => {
    await expectCode(B.call("updateTask", { taskId: taskOfA, title: "hacked" }), "not-found");
  });

  it("toggleSubtask -> not-found", async () => {
    await expectCode(B.call("toggleSubtask", { taskId: taskOfA, subtaskId: "s1" }), "not-found");
  });

  it("a task that does not exist gives the same not-found error", async () => {
    await expectCode(B.call("deleteTask", { taskId: "doesNotExist123" }), "not-found");
  });

  it("A's task is unchanged after B's attempts", async () => {
    const snap = await getDoc(doc(A.db, "tasks", taskOfA));
    expect(snap.data()).toMatchObject({ title: "A's private assignment", completed: false });
  });
});

describe("validation", () => {
  it("rejects unknown fields such as ownerId", async () => {
    await expectCode(A.call("createTask", { title: "x", ownerId: "someoneElse" }), "invalid-argument");
  });

  it("rejects empty and too-long titles", async () => {
    await expectCode(A.call("createTask", { title: "   " }), "invalid-argument");
    await expectCode(A.call("createTask", { title: "x".repeat(121) }), "invalid-argument");
  });

  it("rejects bad enums, bad task IDs and far-away due dates", async () => {
    await expectCode(A.call("createTask", { title: "x", priority: "urgent" }), "invalid-argument");
    await expectCode(A.call("deleteTask", { taskId: "../users/x" }), "invalid-argument");
    await expectCode(
      A.call("createTask", { title: "x", dueDate: "2099-01-01T00:00:00Z" }),
      "invalid-argument",
    );
  });
});

describe("owner can manage their own task", () => {
  it("create sets ownerId and server fields", async () => {
    const t = (await getDoc(doc(A.db, "tasks", taskOfA))).data();
    expect(t.ownerId).toBe(A.auth.currentUser.uid);
    expect(t.createdAt).toBeTruthy();
    expect(t.status).toBe("todo");
  });

  it("toggle flips completed and status", async () => {
    await expect(A.call("toggleTask", { taskId: taskOfA })).resolves.toMatchObject({ completed: true });
    const t = (await getDoc(doc(A.db, "tasks", taskOfA))).data();
    expect(t).toMatchObject({ completed: true, status: "done" });
    expect(t.completedAt).toBeTruthy();
  });

  it("update changes whitelisted fields", async () => {
    await A.call("updateTask", { taskId: taskOfA, title: "Renamed", status: "in_progress" });
    const t = (await getDoc(doc(A.db, "tasks", taskOfA))).data();
    expect(t).toMatchObject({ title: "Renamed", status: "in_progress", completed: false, completedAt: null });
  });

  it("logStudySession adds minutes to the profile", async () => {
    await A.call("ensureProfile", {});
    await A.call("logStudySession", { taskId: taskOfA, minutes: 25 });
    const u = (await getDoc(doc(A.db, "users", A.auth.currentUser.uid))).data();
    expect(u.studyMinutesTotal).toBe(25);
  });

  it("delete removes it", async () => {
    await A.call("deleteTask", { taskId: taskOfA });
    // A deleted doc can't satisfy the read rule, so the read is either denied or empty.
    const exists = await getDoc(doc(A.db, "tasks", taskOfA)).then((s) => s.exists(), () => false);
    expect(exists).toBe(false);
  });
});

describe("rate limiting", () => {
  it("blocks more than 30 writes per minute", async () => {
    const { id } = await B.call("createTask", { title: "spam target" });
    const results = [];
    for (let i = 0; i < 31; i++) {
      results.push(await B.call("toggleTask", { taskId: id }).then(() => "ok", (e) => e.code));
    }
    expect(results).toContain("functions/resource-exhausted");
  });
});
