// Console helpers for the security demo (CLAUDE.md §12). Open DevTools and try e.g.
//   await planner.getDocs(planner.collection(planner.db, 'tasks'))           -> permission-denied
//   await planner.addDoc(planner.collection(planner.db, 'tasks'), { title: 'x' }) -> permission-denied
//   await planner.call('deleteTask', { taskId: '<someone else’s id>' })          -> not-found
//
// This grants nothing new: anyone can load the Firebase SDK in their own browser with the
// public web config. Security comes from the Rules and Cloud Functions, not from hiding the SDK.
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { auth, db, functions } from '../firebase'

export function installDemoConsole() {
  window.planner = {
    db,
    auth,
    collection,
    doc,
    query,
    where,
    getDoc,
    getDocs,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    uid: () => auth.currentUser?.uid,
    call: (name, data) => httpsCallable(functions, name)(data).then((r) => r.data),
  }
}
