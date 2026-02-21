import nodemailer from "nodemailer";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { google } from "googleapis";
import { markAsSent, markAsError } from "../helper/markings.js";

dotenv.config();

// ---------- CONFIG ----------
const SHEET_ID = process.env.SHEET_ID;
const SHEET_NAME = process.env.SHEET_NAME;
const READ_RANGE = `${SHEET_NAME}!A2:G`; // <-- Include column G
const TEMPLATE_PATH = path.join(process.cwd(), "templates", "linkedin_post.html");

// ---------- GOOGLE AUTH ----------
const SERVICE_ACCOUNT_PATH = path.join(
  process.cwd(),
  "google-service.json"
);

const auth = new google.auth.GoogleAuth({
  keyFile: SERVICE_ACCOUNT_PATH,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

const sheets = google.sheets({ version: "v4", auth });

// ---------- EMAIL TRANSPORT ----------
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ---------- READ SHEET ----------
async function readSheet() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: READ_RANGE,
  });

  return res.data.values || [];
}

function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

// ---------- GET RESUME PATH ----------
function getResumePath(type) {
  const basePath = path.join(process.cwd(), "attachments", "resume_collections");

  switch (type?.toLowerCase()) {
    case "flutter":
      return path.join(basePath, "Mobile_App_Dev", "shristy_jaiswal_resume.pdf");
    case "react_native":
      return path.join(basePath, "Mobile_App_Dev", "shristy_jaiswal_resume.pdf");
    default:
      // fallback
      return path.join(process.cwd(), "attachments", "shristy_jaiswal_resume.pdf");
  }
}

// ---------- SEND EMAIL ----------
async function sendEmail(name, email, post_link, position, resumeType) {
  if (!isValidEmail(email)) {
    throw new Error("Invalid email format");
  }

  let html;
  try {
    html = fs.readFileSync(TEMPLATE_PATH, "utf-8");
  } catch {
    throw new Error("Email template not found");
  }

  html = html
    .replace(/{{PersonName}}/g, name)
    .replace(/{{post_link}}/g, post_link)
    .replace(/{{Position}}/g, position);

  const RESUME_PATH = getResumePath(resumeType);

  try {
    await transporter.sendMail({
      from: {
        name: "Shristy Jaiswal",
        address: process.env.EMAIL_USER,
      },
      to: email,
      subject: position,
      html,
      attachments: [
        {
          filename: path.basename(RESUME_PATH),
          path: RESUME_PATH,
        },
      ],
    });

    console.log(`✅ Sent to ${name} <${email}>`);
  } catch (err) {
    throw new Error(err.message || "SMTP send failed");
  }
}

// ---------- MAIN ----------
(async () => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      throw new Error("Missing EMAIL_USER or EMAIL_PASS");
    }

    const rows = await readSheet();

    for (let i = 0; i < rows.length; i++) {
      const [name, email, post_link, position, status, , resumeType] = rows[i]; // <-- resumeType is column G
      const sheetRowNumber = i + 2;

      if (!name || !email) continue;
      if (status === "SENT") continue;

      try {
        await sendEmail(name, email, post_link, position, resumeType);
        await markAsSent(sheetRowNumber);
      } catch (err) {
        console.error(`❌ Failed for ${email}:`, err.message);
        await markAsError(sheetRowNumber);
      }
    }

    console.log("🎉 Email sending completed");
  } catch (err) {
    console.error("❌ Error:", err.message);
  }
})();
