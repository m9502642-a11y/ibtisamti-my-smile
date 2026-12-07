import { clearSessionCookie, sendJson } from "../server/backend.js";

export default function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "الطريقة غير مدعومة." });
  }

  clearSessionCookie(response);
  return sendJson(response, 200, { ok: true });
}
