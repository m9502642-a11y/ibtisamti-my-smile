import { getDatabase, readJson, requireAdmin, requireUser, sendError, sendJson } from "../server/backend.js";

const isValidPin = value => /^\d{4}$/.test(String(value || ""));
const isValidUsername = value => /^[a-z0-9._-]{3,30}$/.test(String(value || "").trim().toLowerCase());

export default async function handler(request, response) {
  try {
    const currentUser = await requireUser(request);
    requireAdmin(currentUser);
    const database = getDatabase();

    if (request.method === "GET") {
      const { data, error } = await database
        .from("users")
        .select("id, username, role, must_change_pin, created_at")
        .order("username");
      if (error) throw error;
      return sendJson(response, 200, { users: data });
    }

    if (request.method === "POST") {
      const { username, pin, role } = await readJson(request);
      const normalizedUsername = String(username || "").trim().toLowerCase();
      if (!isValidUsername(normalizedUsername)) {
        return sendJson(response, 400, { error: "اسم المستخدم: من 3 إلى 30 حرفاً إنجليزياً أو رقماً أو . _ -." });
      }
      if (!isValidPin(pin)) return sendJson(response, 400, { error: "رمز PIN يجب أن يتكون من 4 أرقام." });
      if (!["admin", "reception"].includes(role)) return sendJson(response, 400, { error: "صلاحية المستخدم غير صحيحة." });

      const { data: hashedPin, error: hashError } = await database.rpc("hash_internal_pin", { p_pin: String(pin) });
      if (hashError) throw hashError;
      const { data, error } = await database
        .from("users")
        .insert({ username: normalizedUsername, pin_code: hashedPin, role, must_change_pin: true })
        .select("id, username, role, must_change_pin, created_at")
        .single();
      if (error?.code === "23505") return sendJson(response, 409, { error: "اسم المستخدم مستخدم بالفعل." });
      if (error) throw error;
      return sendJson(response, 201, { user: data });
    }

    if (request.method === "DELETE") {
      const { id } = await readJson(request);
      if (typeof id !== "string" || !id) return sendJson(response, 400, { error: "معرّف المستخدم غير صحيح." });
      if (id === currentUser.id) return sendJson(response, 400, { error: "لا يمكنك حذف حسابك الحالي." });

      const { data: target, error: targetError } = await database
        .from("users")
        .select("id, role")
        .eq("id", id)
        .maybeSingle();
      if (targetError) throw targetError;
      if (!target) return sendJson(response, 404, { error: "المستخدم غير موجود." });

      if (target.role === "admin") {
        const { count, error: countError } = await database
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin");
        if (countError) throw countError;
        if (count <= 1) return sendJson(response, 400, { error: "لا يمكن حذف آخر حساب مدير." });
      }

      const { error } = await database.from("users").delete().eq("id", id);
      if (error) throw error;
      return sendJson(response, 200, { ok: true });
    }

    response.setHeader("Allow", "GET, POST, DELETE");
    return sendJson(response, 405, { error: "الطريقة غير مدعومة." });
  } catch (error) {
    return sendError(response, error);
  }
}
