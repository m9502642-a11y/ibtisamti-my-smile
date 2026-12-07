import { getDatabase, readJson, requireUser, sendError, sendJson } from "../server/backend.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "الطريقة غير مدعومة." });
  }

  try {
    const user = await requireUser(request, { allowPinChange: true });
    const { currentPin, newPin } = await readJson(request);
    if (!/^\d{4}$/.test(String(currentPin || "")) || !/^\d{4}$/.test(String(newPin || ""))) {
      return sendJson(response, 400, { error: "رمز PIN يجب أن يتكون من 4 أرقام." });
    }
    if (String(currentPin) === String(newPin)) {
      return sendJson(response, 400, { error: "اختر رمز PIN مختلفاً عن الرمز الحالي." });
    }

    const database = getDatabase();
    const { data: verification, error: verifyError } = await database.rpc("verify_internal_pin", {
      p_username: user.username,
      p_pin: String(currentPin),
    });
    if (verifyError) throw verifyError;
    const verifiedUser = Array.isArray(verification) ? verification[0] : verification;
    if (!verifiedUser?.user_id || verifiedUser.user_id !== user.id) {
      return sendJson(response, 401, { error: "رمز PIN الحالي غير صحيح." });
    }

    const { data: hashedPin, error: hashError } = await database.rpc("hash_internal_pin", { p_pin: String(newPin) });
    if (hashError) throw hashError;
    const { error: updateError } = await database
      .from("users")
      .update({ pin_code: hashedPin, must_change_pin: false, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    if (updateError) throw updateError;

    return sendJson(response, 200, { ok: true });
  } catch (error) {
    return sendError(response, error);
  }
}
