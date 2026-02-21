import nodemailer from "nodemailer";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { google } from "googleapis";

dotenv.config();

// ---------- CONFIG ----------
const SHEET_ID = process.env.SHEET_ID;
const SHEET_NAME = "recruitment_agency";
const READ_RANGE = `${SHEET_NAME}!A2:D`;

const TEMPLATE_PATH = path.join(
  process.cwd(),
  "templates",
  "recruitment_agency.html"
);

const RESUME_PATH = path.join(
  process.cwd(),
  "attachments",
  "resume_collections",
  "Mobile_App_Dev",
  "shristy_jaiswal_resume.pdf"
);

const SERVICE_ACCOUNT_PATH = path.join(
  process.cwd(),
  "google-service.json"
);

// ---------- GOOGLE AUTH ----------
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

// ---------- HELPERS ----------
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function todayDate() {
  return new Date().toLocaleDateString("en-GB");
}

// ---------- GET SHEET ID ----------
async function getSheetIdByName(sheetName) {
  const res = await sheets.spreadsheets.get({
    spreadsheetId: SHEET_ID,
  });

  const sheet = res.data.sheets.find(
    s => s.properties.title === sheetName
  );

  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" not found`);
  }

  return sheet.properties.sheetId;
}

// ---------- SEND EMAIL ----------
async function sendEmail(email) {
  if (!isValidEmail(email)) {
    throw new Error("Invalid email format");
  }

  const html = fs.readFileSync(TEMPLATE_PATH, "utf-8");

  await transporter.sendMail({
    from: {
      name: "Shristy Jaiswal",
      address: process.env.EMAIL_USER,
    },
    to: email,
    subject: "Application for Full Stack Developer",
    html,
    attachments: [
      {
        filename: "shristy_jaiswal_resume.pdf",
        path: RESUME_PATH,
      },
    ],
  });

  console.log(`✅ Sent to ${email}`);
}

// ---------- MARK SENT + GREEN ROW ----------
async function markAsSent(rowNumber, sheetId) {
  // Status + Date
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!C${rowNumber}:D${rowNumber}`,
    valueInputOption: "RAW",
    requestBody: {
      values: [["SENT", todayDate()]],
    },
  });

  // Green background
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      requests: [
        {
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: rowNumber - 1,
              endRowIndex: rowNumber,
            },
            cell: {
              userEnteredFormat: {
                backgroundColor: {
                  red: 0.8,
                  green: 1,
                  blue: 0.8,
                },
              },
            },
            fields: "userEnteredFormat.backgroundColor",
          },
        },
      ],
    },
  });
}

// ---------- READ SHEET ----------
async function readSheet() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: READ_RANGE,
  });

  return res.data.values || [];
}

// ---------- MAIN ----------
(async () => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      throw new Error("Missing EMAIL_USER or EMAIL_PASS");
    }

    const sheetId = await getSheetIdByName(SHEET_NAME);
    const rows = await readSheet();

    for (let i = 0; i < rows.length; i++) {
      const [email, companyName, status] = rows[i];
      const rowNumber = i + 2;

      if (!email) continue;
      if (status === "SENT") continue;

      try {
        await sendEmail(email);
        await markAsSent(rowNumber, sheetId);
      } catch (err) {
        console.error(`❌ Failed for ${email}: ${err.message}`);
      }
    }

    console.log("🎉 Campaign completed successfully");
  } catch (err) {
    console.error("❌ Fatal error:", err.message);
  }
})();
