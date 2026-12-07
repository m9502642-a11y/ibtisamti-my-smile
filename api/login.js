import { getDatabase, readJson, sendError, sendJson, setSessionCookie } from "../server/backend.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "الطريقة غير مدعومة." });
  }

  try {
    const { username, pin } = await readJson(request);
    const normalizedUsername = typeof username === "string" ? username.trim().toLowerCase() : "";
    if (!/^[a-z0-9._-]{3,30}$/.test(normalizedUsername) || !/^\d{4}$/.test(String(pin || ""))) {
      return sendJson(response, 400, { error: "أدخل اسم مستخدم صحيحاً ورمز PIN من 4 أرقام." });
    }

    const database = getDatabase();
    const { data, error } = await database.rpc("verify_internal_pin", {
      p_username: normalizedUsername,
      p_pin: String(pin),
    });
    if (error) throw error;

    const user = Array.isArray(data) ? data[0] : data;
    if (user?.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      return sendJson(response, 429, { error: "تم إيقاف المحاولات مؤقتاً بعد إدخال PIN خاطئ عدة مرات. حاول بعد 15 دقيقة." });
    }
    if (!user?.user_id) return sendJson(response, 401, { error: "اسم المستخدم أو رمز PIN غير صحيح." });

    const sessionUser = {
      id: user.user_id,
      username: user.username,
      role: user.role,
      must_change_pin: user.must_change_pin,
    };
    setSessionCookie(response, sessionUser);
    return sendJson(response, 200, { user: sessionUser });
  } catch (error) {
    return sendError(response, error);
  }
}
