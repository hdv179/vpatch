import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

let auth;

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey
    && firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY"
    && firebaseConfig.appId
    && firebaseConfig.appId !== "YOUR_FIREBASE_APP_ID"
    && firebaseConfig.authDomain
    && firebaseConfig.databaseURL
  );
}

export function getFirebaseAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error("Cấu hình Firebase chưa đầy đủ.");
  }

  if (!auth) {
    auth = getAuth(initializeApp(firebaseConfig));
  }
  return auth;
}
