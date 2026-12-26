const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const admin = require("firebase-admin");

function getFirebaseCredential() {
  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    return admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    });
  }

  if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      if (parsed.private_key) {
        parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
      }
      return admin.credential.cert(parsed);
    } catch {}
  }

  const localKeyPath = path.resolve(__dirname, "../config/firebaseServiceAccount.json");
  if (fs.existsSync(localKeyPath)) {
    const serviceAccount = require(localKeyPath);
    return admin.credential.cert(serviceAccount);
  }

  throw new Error(
    "Firebase credentials not found! Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in your .env file, or place firebaseServiceAccount.json in backend/config/."
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: getFirebaseCredential(),
    databaseURL: process.env.DATABASE_URL || process.env.FIREBASE_DB_URL,
  });
}

const db = admin.database();

db.ref(".info/connected").on("value", (snapshot) => {
  if (snapshot.val() === true) {
    console.log("Firebase Realtime Database connected");
  }
});

module.exports = { admin, db };
