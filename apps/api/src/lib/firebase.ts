import admin from "firebase-admin";

import { config } from "../config.js";

const privateKey = config.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n");
const canInitializeFirebase =
  Boolean(config.FIREBASE_PROJECT_ID) &&
  Boolean(config.FIREBASE_CLIENT_EMAIL) &&
  privateKey.includes("BEGIN PRIVATE KEY");

let firebaseConfigured = false;

if (!admin.apps.length && canInitializeFirebase) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        clientEmail: config.FIREBASE_CLIENT_EMAIL,
        privateKey,
        projectId: config.FIREBASE_PROJECT_ID
      })
    });
    firebaseConfigured = true;
  } catch (error) {
    firebaseConfigured = false;
    console.warn("Firebase Admin disabled for local startup:", error);
  }
}

export const firebaseAdmin = admin;
export const isFirebaseConfigured = firebaseConfigured;

export const verifyFirebaseToken = async (token: string) => {
  if (!firebaseConfigured) {
    throw new Error("Firebase Admin credentials are not configured.");
  }

  return firebaseAdmin.auth().verifyIdToken(token);
};
