# Wiring the Strategy Diagnostic to Google Sheets

This captures every submission — contact info, all 12 answers, the six dimension
scores, the archetype, and the two focus areas — into a Google Sheet in real time,
the moment someone clicks **Finish & View Report**.

**Your response sheet is already created:**
[Strategy Diagnostic — Responses](https://docs.google.com/spreadsheets/d/1CHuQ9v4rddhwWpv2XlmqLSbPTGijgrcdH1D5q0sZNLY/edit)

There are three steps: add the script, deploy it, and paste the URL into the app.

---

## Step 1 — Add the script to the sheet

1. Open the response sheet (link above).
2. Menu: **Extensions → Apps Script**. A new editor tab opens.
3. Delete whatever is in the default `Code.gs`.
4. Open `backend/Code.gs` from this project, copy all of it, and paste it in.
5. Click the **Save** icon (💾).

The script already points at your sheet by ID, so nothing to edit.

## Step 2 — Deploy it as a Web App

1. In the Apps Script editor, click **Deploy → New deployment** (top right).
2. Click the gear next to "Select type" and choose **Web app**.
3. Fill in:
   - **Description:** `Strategy Diagnostic logger` (anything works)
   - **Execute as:** **Me** (your account)
   - **Who has access:** **Anyone**  ← required so the public assessment can post to it
4. Click **Deploy**.
5. Google will ask you to **authorize** — approve it with your account. (You may see
   an "unverified app" screen; click **Advanced → Go to … (unsafe)** — it's your own
   script, this is normal for personal Apps Script.)
6. Copy the **Web app URL** it gives you. It looks like:
   `https://script.google.com/macros/s/AKfyc.../exec`

Quick check: paste that URL into a browser. You should see
*"Strategy Diagnostic logger is running."* — that means it's live.

## Step 3 — Point the app at the URL

Open `JS/app.js` and paste your URL into the empty constant near the top:

```js
const GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfyc.../exec';
```

Save, commit, and redeploy the site. That's it — submissions now land in the sheet.

> Tell me the URL and I'll paste it into `app.js` and commit it for you.

---

## Testing it

Open the live diagnostic, fill in the four contact fields, answer all 12 statements,
and click **Finish & View Report**. A new row should appear in the sheet within a
second or two.

If nothing shows up, open the browser's developer console (F12) on the diagnostic
page and look for an error from the submit step — usually it's a mismatched or
un-redeployed URL.

---

## The sheet layout

One row per submission, columns in this order:

| Column | Contents |
|---|---|
| Timestamp | When they submitted |
| Name / Email / Role / Company | The four contact fields |
| Archetype | Their Strategy Realization Profile |
| Focus Areas | Their two weakest dimensions (e.g. `IN, OU`) |
| Score SS … Score AG | The six dimension averages (1–5) |
| Q1 (SS) … Q12 (AG) | Each individual answer (1–5) |

Dimension codes: **SS** Strategic Strength · **TR** Translation · **IN** Investments ·
**PO** Portfolio/Initiatives · **OU** Outcomes · **AG** Agility.

## Notes

- **Changing the script later?** After any edit you must **Deploy → Manage deployments
  → Edit (pencil) → Version: New version → Deploy**. Editing the code alone does *not*
  update the live URL. (The URL itself stays the same.)
- **Export to Excel** anytime from the sheet: **File → Download → Microsoft Excel (.xlsx)**.
- **Privacy:** the intro screen tells respondents their data is confidential — the sheet
  is private to your Google account unless you share it.
