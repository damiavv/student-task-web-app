"use strict";

const {HttpsError} = require("firebase-functions/v2/https");

const WINDOW_MS = 60 * 1000;
const MAX_WRITES_PER_WINDOW = 30;
const MAX_TASKS_PER_USER = 500;

/**
 * Reads the caller's rate-limit counter inside a transaction and throws if they are over the limit.
 * Firestore transactions need every read before any write, so this returns a `commit` function:
 * call it after your other reads to record the write.
 *
 * Stored at rateLimits/{uid}. Security Rules deny all client access to that collection.
 *
 * @param {FirebaseFirestore.Firestore} db
 * @param {FirebaseFirestore.Transaction} tx
 * @param {string} uid
 * @return {Promise<() => void>}
 */
async function reserveWrite(db, tx, uid) {
  const ref = db.collection("rateLimits").doc(uid);
  const snap = await tx.get(ref);
  const now = Date.now();
  let {windowStart = 0, count = 0} = snap.exists ? snap.data() : {};

  if (now - windowStart >= WINDOW_MS) {
    windowStart = now;
    count = 0;
  }
  if (count >= MAX_WRITES_PER_WINDOW) {
    throw new HttpsError("resource-exhausted", "Too many changes in a short time. Please wait a minute.");
  }
  return () => tx.set(ref, {windowStart, count: count + 1});
}

/**
 * Throws if the user already owns the maximum number of tasks. Must run inside the transaction.
 * @param {FirebaseFirestore.Firestore} db
 * @param {FirebaseFirestore.Transaction} tx
 * @param {string} uid
 */
async function assertTaskQuota(db, tx, uid) {
  const countSnap = await tx.get(db.collection("tasks").where("ownerId", "==", uid).count());
  if (countSnap.data().count >= MAX_TASKS_PER_USER) {
    throw new HttpsError(
        "resource-exhausted",
        `You can have at most ${MAX_TASKS_PER_USER} tasks. Delete some old ones first.`,
    );
  }
}

module.exports = {reserveWrite, assertTaskQuota, MAX_WRITES_PER_WINDOW, MAX_TASKS_PER_USER};
