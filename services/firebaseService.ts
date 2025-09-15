/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, get, child, push, type Database, type Unsubscribe } from 'firebase/database';
import { firebaseConfig } from '../firebaseConfig';
import type { ChatMessage, ActivityNotification } from '../types';

let app: FirebaseApp | null = null;
let db: Database | null = null;

// Initialize Firebase only if the config is not a placeholder
if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
  try {
    app = initializeApp(firebaseConfig);
    db = getDatabase(app);
  } catch (e) {
    console.error("Firebase initialization failed. Ensure your firebaseConfig is correct.", e);
  }
} else {
  console.warn("Firebase is not configured. Multi-device sync will be disabled. Please update firebaseConfig.ts.");
}

const listeners: { [sessionCode: string]: Unsubscribe } = {};

/**
 * Subscribes to a session's data in the Realtime Database.
 * @param sessionCode The unique code for the session.
 * @param onData A callback function to handle incoming data.
 */
export const initSessionListener = (
  sessionCode: string,
  onData: (data: any) => void
) => {
  if (!db) return;
  
  // Clean up any old listener for this session code first
  if (listeners[sessionCode]) {
    listeners[sessionCode]();
  }

  const sessionRef = ref(db, `sessions/${sessionCode}`);
  listeners[sessionCode] = onValue(sessionRef, (snapshot) => {
    onData(snapshot.val() || {});
  });
};

/**
 * Unsubscribes from a session's data changes.
 * @param sessionCode The unique code for the session.
 */
export const closeSessionListener = (sessionCode: string) => {
  if (listeners[sessionCode]) {
    listeners[sessionCode]();
    delete listeners[sessionCode];
  }
};

/**
 * Posts new data (chat message or activity) to a session.
 * @param sessionCode The session to post to.
 * @param dataType The type of data ('messages' or 'activity').
 * @param data The data payload.
 */
export const postData = (
  sessionCode: string,
  dataType: 'messages' | 'activity',
  data: ChatMessage | ActivityNotification
) => {
  if (!db) return;
  const sessionRef = ref(db, `sessions/${sessionCode}/${dataType}`);
  const newItemRef = push(sessionRef);
  set(newItemRef, data);
};

/**
 * Clears all data from a specific path in a session (e.g., all activity).
 * @param sessionCode The session to modify.
 * @param dataType The type of data to clear.
 */
export const clearData = (
  sessionCode: string,
  dataType: 'messages' | 'activity'
) => {
    if (!db) return;
    const pathRef = ref(db, `sessions/${sessionCode}/${dataType}`);
    set(pathRef, null);
}

/**
 * Checks if a session with the given code exists in the database.
 * @param sessionCode The code to check.
 * @returns A boolean indicating if the session exists.
 */
export const checkSessionExists = async (sessionCode: string): Promise<boolean> => {
    if (!db) return false;
    const sessionRef = ref(db);
    try {
        const snapshot = await get(child(sessionRef, `sessions/${sessionCode}`));
        return snapshot.exists();
    } catch (error) {
        console.error("Error checking for session:", error);
        return false;
    }
}

/**
 * Generates a random 6-character alphanumeric code for sessions.
 * @returns A 6-character session code.
 */
export const generateSessionCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};