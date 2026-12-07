import { requireUser, sendError, sendJson } from "../server/backend.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendJson(response, 405, { error: "الطريقة غير مدعومة." });
  }

  try {
    const user = await requireUser(request, { allowPinChange: true });
    return sendJson(response, 200, { user });
  } catch (error) {
    return sendError(response, error);
  }
}
