"use strict";

const {onCall, HttpsError} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue, Timestamp} = require("firebase-admin/firestore");
const {ZodError} = require("zod");

const {
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
  toggleSubtaskSchema,
  studySessionSchema,
  profileSchema,
} = require("./validation");
const {reserveWrite, assertTaskQuota} = require("./rateLimit");

initializeApp();
const db = getFirestore();

const isEmulator = process.env.FUNCTIONS_EMULATOR === "true";
const PROJECT_ID = process.env.GCLOUD_PROJECT || "task-planner-aa0f2";

const CALLABLE_OPTIONS = {
  region: "asia-southeast2",
  // App Check is enforced in production. The emulator has no reCAPTCHA, so it is skipped there.
  enforceAppCheck: !isEmulator,
  cors: [
    `https://${PROJECT_ID}.web.app`,
    `https://${PROJECT_ID}.firebaseapp.com`,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5000",
  ],
};

// Same message whether the task does not exist or belongs to someone else,
// so a caller cannot probe which task IDs exist.
const notFound = () => new HttpsError("not-found", "Task not found.");

/**
 * Wraps a handler with the checks every function shares:
 * signed-in user, strict schema validation, and safe error handling.
 * @param {import("zod").ZodType} schema
 * @param {(uid: string, data: any, request: any) => Promise<object>} handler
 * @return {import("firebase-functions/v2/https").CallableFunction}
 */
function secureCall(schema, handler) {
  return onCall(CALLABLE_OPTIONS, async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Please sign in first.");
    }
    try {
      const data = schema.parse(request.data ?? {});
      return await handler(request.auth.uid, data, request);
    } catch (err) {
      if (err instanceof HttpsError) throw err;
      if (err instanceof ZodError) {
        const issue = err.issues[0];
        const message = issue?.code === "unrecognized_keys" ?
          "Request contains fields that are not allowed." :
          issue?.message || "Invalid input.";
        throw new HttpsError("invalid-argument", message);
      }
      logger.error("Unexpected error", {uid: request.auth.uid, error: err});
      throw new HttpsError("internal", "Something went wrong. Please try again.");
    }
  });
}

/**
 * Reads a task inside a transaction and checks the caller owns it.
 * @param {FirebaseFirestore.Transaction} tx
 * @param {string} taskId
 * @param {string} uid
 * @return {Promise<{ref: FirebaseFirestore.DocumentReference, task: object}>}
 */
async function getOwnedTask(tx, taskId, uid) {
  const ref = db.collection("tasks").doc(taskId);
  const snap = await tx.get(ref);
  if (!snap.exists || snap.get("ownerId") !== uid) throw notFound();
  return {ref, task: snap.data()};
}

/**
 * Converts validated task fields to what is stored in Firestore.
 * @param {object} fields
 * @return {object}
 */
function toStored(fields) {
  const out = {...fields};
  if (out.dueDate !== undefined) {
    out.dueDate = out.dueDate === null ? null : Timestamp.fromDate(out.dueDate);
  }
  return out;
}

/**
 * Fields that follow from status.
 * @param {string} status
 * @return {object}
 */
function statusFields(status) {
  const done = status === "done";
  return {
    status,
    completed: done,
    completedAt: done ? FieldValue.serverTimestamp() : null,
  };
}

/**
 * Today's date (YYYY-MM-DD) in Malaysia time, used to bucket study minutes per day.
 * @return {string}
 */
function malaysiaDateKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// CREATE
exports.createTask = secureCall(createTaskSchema, async (uid, data) => {
  const ref = db.collection("tasks").doc();
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    await assertTaskQuota(db, tx, uid);
    commit();
    tx.set(ref, {
      ...toStored(data),
      ...statusFields(data.status),
      ownerId: uid, // always from the verified token, never from input
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return {id: ref.id};
});

// UPDATE (partial, whitelisted fields only)
exports.updateTask = secureCall(updateTaskSchema, async (uid, data) => {
  const {taskId, ...fields} = data;
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    const {ref, task} = await getOwnedTask(tx, taskId, uid);
    commit();
    const update = {...toStored(fields), updatedAt: FieldValue.serverTimestamp()};
    if (fields.status !== undefined && fields.status !== task.status) {
      Object.assign(update, statusFields(fields.status));
    }
    tx.update(ref, update);
  });
  return {ok: true};
});

// TOGGLE complete / not complete
exports.toggleTask = secureCall(taskIdSchema, async (uid, {taskId}) => {
  let completed = false;
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    const {ref, task} = await getOwnedTask(tx, taskId, uid);
    commit();
    completed = !task.completed;
    tx.update(ref, {
      ...statusFields(completed ? "done" : "todo"),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return {ok: true, completed};
});

// DELETE
exports.deleteTask = secureCall(taskIdSchema, async (uid, {taskId}) => {
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    const {ref} = await getOwnedTask(tx, taskId, uid);
    commit();
    tx.delete(ref);
  });
  return {ok: true};
});

// TOGGLE one subtask
exports.toggleSubtask = secureCall(toggleSubtaskSchema, async (uid, {taskId, subtaskId}) => {
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    const {ref, task} = await getOwnedTask(tx, taskId, uid);
    const list = Array.isArray(task.subtasks) ? task.subtasks : [];
    if (!list.some((s) => s.id === subtaskId)) throw new HttpsError("not-found", "Subtask not found.");
    commit();
    tx.update(ref, {
      subtasks: list.map((s) => (s.id === subtaskId ? {...s, done: !s.done} : s)),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return {ok: true};
});

// LOG a finished focus session
exports.logStudySession = secureCall(studySessionSchema, async (uid, {taskId, minutes}) => {
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    if (taskId) await getOwnedTask(tx, taskId, uid);
    commit();
    tx.set(
        db.collection("users").doc(uid),
        {
          studyMinutesTotal: FieldValue.increment(minutes),
          dailyStudyMinutes: {[malaysiaDateKey()]: FieldValue.increment(minutes)},
        },
        {merge: true},
    );
  });
  return {ok: true};
});

// CREATE the profile on first login, or change the display name
exports.ensureProfile = secureCall(profileSchema, async (uid, {displayName}, request) => {
  await db.runTransaction(async (tx) => {
    const commit = await reserveWrite(db, tx, uid);
    const ref = db.collection("users").doc(uid);
    const snap = await tx.get(ref);
    if (snap.exists && displayName === undefined) return; // nothing to do, don't count it
    commit();
    if (!snap.exists) {
      const email = request.auth.token.email || "";
      tx.set(ref, {
        displayName: displayName || email.split("@")[0].slice(0, 50) || "Student",
        studyMinutesTotal: 0,
        dailyStudyMinutes: {},
        createdAt: FieldValue.serverTimestamp(),
      });
    } else {
      tx.update(ref, {displayName});
    }
  });
  return {ok: true};
});
