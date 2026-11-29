// Firestore Security Rules tests. Run with `npm run test:rules` (starts the Firestore emulator).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const PROJECT_ID = "demo-planner";
let env;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  // Seed data with rules disabled (this is what the Admin SDK in Cloud Functions does).
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "tasks/taskA"), { ownerId: "alice", title: "Alice task", dueDate: null });
    await setDoc(doc(db, "tasks/taskB"), { ownerId: "bob", title: "Bob task", dueDate: null });
    await setDoc(doc(db, "users/alice"), { displayName: "Alice", studyMinutesTotal: 0 });
    await setDoc(doc(db, "users/bob"), { displayName: "Bob", studyMinutesTotal: 0 });
    await setDoc(doc(db, "rateLimits/alice"), { count: 1, windowStart: 0 });
  });
});

const alice = () => env.authenticatedContext("alice").firestore();
const guest = () => env.unauthenticatedContext().firestore();

describe("tasks: reads", () => {
  it("unauthenticated user cannot read any task", async () => {
    await assertFails(getDoc(doc(guest(), "tasks/taskA")));
    await assertFails(getDocs(collection(guest(), "tasks")));
  });

  it("user A can read their own task", async () => {
    await assertSucceeds(getDoc(doc(alice(), "tasks/taskA")));
  });

  it("user A can list their own tasks with the owner filter", async () => {
    const q = query(collection(alice(), "tasks"), where("ownerId", "==", "alice"));
    await assertSucceeds(getDocs(q));
  });

  it("user A cannot read user B's task", async () => {
    await assertFails(getDoc(doc(alice(), "tasks/taskB")));
  });

  it("user A cannot list user B's tasks", async () => {
    const q = query(collection(alice(), "tasks"), where("ownerId", "==", "bob"));
    await assertFails(getDocs(q));
  });

  it("user A cannot list all tasks without the owner filter", async () => {
    await assertFails(getDocs(collection(alice(), "tasks")));
  });
});

describe("tasks: no direct client writes", () => {
  it("cannot create a task, even one owned by themselves", async () => {
    await assertFails(addDoc(collection(alice(), "tasks"), { ownerId: "alice", title: "x" }));
    await assertFails(setDoc(doc(alice(), "tasks/new"), { ownerId: "alice", title: "x" }));
  });

  it("cannot update their own task or someone else's", async () => {
    await assertFails(updateDoc(doc(alice(), "tasks/taskA"), { title: "changed" }));
    await assertFails(updateDoc(doc(alice(), "tasks/taskB"), { title: "hacked" }));
  });

  it("cannot delete their own task or someone else's", async () => {
    await assertFails(deleteDoc(doc(alice(), "tasks/taskA")));
    await assertFails(deleteDoc(doc(alice(), "tasks/taskB")));
  });

  it("guest cannot write tasks", async () => {
    await assertFails(addDoc(collection(guest(), "tasks"), { ownerId: "alice", title: "x" }));
  });
});

describe("users", () => {
  it("can read own profile only", async () => {
    await assertSucceeds(getDoc(doc(alice(), "users/alice")));
    await assertFails(getDoc(doc(alice(), "users/bob")));
    await assertFails(getDoc(doc(guest(), "users/alice")));
  });

  it("cannot write own profile directly", async () => {
    await assertFails(updateDoc(doc(alice(), "users/alice"), { studyMinutesTotal: 99999 }));
    await assertFails(setDoc(doc(alice(), "users/alice"), { displayName: "x" }));
  });
});

describe("rateLimits", () => {
  it("nobody can read or write rateLimits", async () => {
    await assertFails(getDoc(doc(alice(), "rateLimits/alice")));
    await assertFails(getDoc(doc(guest(), "rateLimits/alice")));
    await assertFails(setDoc(doc(alice(), "rateLimits/alice"), { count: 0, windowStart: 0 }));
  });
});

describe("everything else", () => {
  it("unknown collections are denied", async () => {
    await assertFails(getDoc(doc(alice(), "secrets/anything")));
    await assertFails(setDoc(doc(alice(), "secrets/anything"), { a: 1 }));
  });
});
