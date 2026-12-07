import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE = "ibtisamti_session";
const SESSION_LIFETIME_SECONDS = 8 * 60 * 60;

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function getDatabase() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new RequestError(503, "إعدادات Supabase ناقصة على الخادم. أضف SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY إلى .env.local أو إعدادات Vercel.");
  }
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function getSessionSecret() {
  const secret = process.env.APP_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new RequestError(503, "إعداد الجلسات ناقص: أضف APP_SESSION_SECRET (سر عشوائي بطول 32 محرفاً على الأقل) إلى .env.local أو إعدادات Vercel.");
  }
  return secret;
}

function sign(payload) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function readCookie(request, name) {
  const cookieHeader = request.headers.cookie || "";
  const item = cookieHeader.split(";").map(value => value.trim()).find(value => value.startsWith(`${name}=`));
  if (!item) return "";
  try {
    return decodeURIComponent(item.slice(name.length + 1));
  } catch {
    return "";
  }
}

function sessionCookie(value, maxAge) {
  const secure = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

export function setSessionCookie(response, user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    username: user.username,
    role: user.role,
    expiresAt: Date.now() + SESSION_LIFETIME_SECONDS * 1000,
  })).toString("base64url");
  response.setHeader("Set-Cookie", sessionCookie(`${payload}.${sign(payload)}`, SESSION_LIFETIME_SECONDS));
}

export function clearSessionCookie(response) {
  response.setHeader("Set-Cookie", sessionCookie("", 0));
}

export async function requireUser(request, { allowPinChange = false } = {}) {
  const token = readCookie(request, SESSION_COOKIE);
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) throw new RequestError(401, "سجّل الدخول للمتابعة.");

  let actualSignature;
  let session;
  try {
    actualSignature = Buffer.from(signature, "base64url");
    const expectedSignature = Buffer.from(sign(payload), "base64url");
    if (actualSignature.length !== expectedSignature.length || !timingSafeEqual(actualSignature, expectedSignature)) {
      throw new RequestError(401, "انتهت صلاحية الجلسة. سجّل الدخول مجدداً.");
    }
    session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(401, "انتهت صلاحية الجلسة. سجّل الدخول مجدداً.");
  }

  if (!session.id || !Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) {
    throw new RequestError(401, "انتهت صلاحية الجلسة. سجّل الدخول مجدداً.");
  }

  const database = getDatabase();
  const { data, error } = await database
    .from("users")
    .select("id, username, role, must_change_pin")
    .eq("id", session.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.username !== session.username || data.role !== session.role) {
    throw new RequestError(401, "الحساب غير متاح. سجّل الدخول مجدداً.");
  }
  if (data.must_change_pin && !allowPinChange) {
    throw new RequestError(403, "يجب تغيير رمز PIN المؤقت قبل استخدام النظام.");
  }
  return data;
}

export function requireAdmin(user) {
  if (user.role !== "admin") throw new RequestError(403, "هذه العملية متاحة للمدير فقط.");
}

export function sendJson(response, status, value) {
  response.setHeader("Cache-Control", "no-store");
  if (typeof response.status === "function" && typeof response.json === "function") {
    response.status(status).json(value);
    return;
  }
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(value));
}

export function sendError(response, error) {
  if (error instanceof RequestError) {
    sendJson(response, error.status, { error: error.message });
    return;
  }

  console.error("Internal API request failed", error);
  const message = error instanceof Error ? error.message : "";
  if (/fetch|network|connect|timeout/i.test(message)) {
    sendJson(response, 503, { error: "تعذر الاتصال بقاعدة البيانات. تحقق من الإنترنت وإعدادات Supabase." });
    return;
  }
  sendJson(response, 500, { error: "حدث خطأ أثناء تنفيذ الطلب. تحقق من إعدادات قاعدة البيانات." });
}

export async function readJson(request) {
  if (request.body && typeof request.body === "object") return request.body;
  if (typeof request.body === "string") {
    try {
      return JSON.parse(request.body);
    } catch {
      throw new RequestError(400, "صيغة البيانات المرسلة غير صحيحة.");
    }
  }

  const chunks = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new RequestError(400, "صيغة البيانات المرسلة غير صحيحة.");
  }
}
