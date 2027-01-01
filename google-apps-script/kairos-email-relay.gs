// Kairos Studio Gmail notification relay
// 1. Replace the placeholder secret below with your own long random phrase.
// 2. Deploy this script as a Web app, execute as you, available to anyone.
// 3. Put the same secret in Render as EMAIL_RELAY_SECRET.

const RELAY_SECRET = "REPLACE_WITH_YOUR_PRIVATE_RELAY_SECRET";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || "{}");
    if (data.secret !== RELAY_SECRET) {
      return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
    }

    GmailApp.sendEmail(data.to, data.subject, data.text, {
      name: "Kairos Studio",
      replyTo: data.replyTo || "",
    });

    return jsonResponse({ ok: true });
  } catch (error) {
    return jsonResponse({ ok: false, error: String(error) }, 500);
  }
}

function jsonResponse(payload, statusCode) {
  // Apps Script Web Apps return HTTP 200 for the response body; the JSON `ok`
  // field still lets the Kairos server detect success or failure.
  return ContentService.createTextOutput(JSON.stringify({ ...payload, statusCode }))
    .setMimeType(ContentService.MimeType.JSON);
}
