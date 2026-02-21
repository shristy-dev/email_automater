import { google } from "googleapis";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const SHEET_ID = process.env.SHEET_ID;
const SHEET_NAME = process.env.SHEET_NAME;

const SERVICE_ACCOUNT_PATH = path.join(
  process.cwd(),
  "google-service.json"
);

const auth = new google.auth.GoogleAuth({
  keyFile: SERVICE_ACCOUNT_PATH,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

const sheets = google.sheets({ version: "v4", auth });

// ---------- HELPERS ----------
export function getCurrentDateTime() {
  return new Date().toISOString().replace("T", " ").split(".")[0];
}

async function getSheetId() {
  const res = await sheets.spreadsheets.get({
    spreadsheetId: SHEET_ID,
  });

  const sheet = res.data.sheets.find(
    (s) => s.properties.title === SHEET_NAME
  );

  return sheet.properties.sheetId;
}

export async function colorRow(rowIndex, color) {
  const sheetId = await getSheetId();

  const colors = {
    GREEN: { red: 0.85, green: 1, blue: 0.85 },
    RED: { red: 1, green: 0.85, blue: 0.85 },
  };

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      requests: [
        {
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: rowIndex - 1,
              endRowIndex: rowIndex,
            },
            cell: {
              userEnteredFormat: {
                backgroundColor: colors[color],
              },
            },
            fields: "userEnteredFormat.backgroundColor",
          },
        },
      ],
    },
  });
}

export async function markAsError(rowIndex) {
  const range = `${SHEET_NAME}!E${rowIndex}:F${rowIndex}`;

  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range,
    valueInputOption: "RAW",
    requestBody: {
      values: [["ERROR", getCurrentDateTime()]],
    },
  });

  await colorRow(rowIndex, "RED");
}

export async function markAsSent(rowIndex) {
  const range = `${SHEET_NAME}!E${rowIndex}:F${rowIndex}`;

  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range,
    valueInputOption: "RAW",
    requestBody: {
      values: [["SENT", getCurrentDateTime()]],
    },
  });

  await colorRow(rowIndex, "GREEN");
}
