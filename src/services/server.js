import express from "express";
import bodyParser from "body-parser";
import admin from "firebase-admin";
import functions from "firebase-functions";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// علشان نجيب مسار ملف JSON
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serviceAccount = JSON.parse(
  fs.readFileSync(path.join(__dirname, "service-account.json"), "utf-8")
);

// 🟢 Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const app = express();
app.use(bodyParser.json());

// 📌 API لإرسال Notification
app.post("/send-notification", async (req, res) => {
  const { token, title, body } = req.body;

  const message = {
    token,
    notification: { title, body },
  };

  try {
    const response = await admin.messaging().send(message);
    console.log("✅ Notification sent:", response);
    res.json({ success: true, response });
  } catch (error) {
    console.error("❌ Error sending notification:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 📌 Cloud Function
export const api = functions.https.onRequest(app);
