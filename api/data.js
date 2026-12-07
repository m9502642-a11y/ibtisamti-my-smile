import { randomUUID } from "node:crypto";
import { getDatabase, readJson, requireUser, RequestError, sendError, sendJson } from "../server/backend.js";

function tableForCollection(collection) {
  if (["patients", "treatments", "appointments"].includes(collection)) return collection;
  return "app_records";
}

function mapDatabaseRow(collection, row) {
  if (collection === "patients") {
    return {
      id: row.id,
      value: { ...(row.data || {}), name: row.name, phone: row.phone, createdAt: row.created_at },
    };
  }
  if (collection === "treatments") {
    return {
      id: row.id,
      value: {
        ...(row.data || {}),
        patientId: row.patient_id,
        notes: row.notes,
        price: Number(row.price),
        date: row.created_at,
      },
    };
  }
  if (collection === "appointments") {
    return {
      id: row.id,
      value: { ...(row.data || {}), patientId: row.patient_id, date: row.date, status: row.status },
    };
  }
  return { id: row.id, value: row.value };
}

function mapInsertRow(collection, id, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RequestError(400, "بيانات السجل غير صالحة.");
  }
  if (collection === "appointments" && (
    typeof value.patientId !== "string" ||
    typeof value.date !== "string" ||
    !Number.isFinite(Date.parse(value.date))
  )) {
    throw new RequestError(400, "بيانات الموعد غير صالحة.");
  }
  if (collection === "patients") {
    return {
      id,
      name: String(value.name || ""),
      phone: String(value.phone || ""),
      created_at: value.createdAt || new Date().toISOString(),
      data: value,
    };
  }
  if (collection === "treatments") {
    return {
      id,
      patient_id: value.patientId || null,
      notes: String(value.notes || ""),
      price: Number(value.price) || 0,
      created_at: value.date || value.createdAt || new Date().toISOString(),
      data: value,
    };
  }
  if (collection === "appointments") {
    return {
      id,
      patient_id: value.patientId,
      date: value.date,
      status: String(value.status || "scheduled"),
      data: value,
    };
  }
  return { id, collection, value };
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "الطريقة غير مدعومة." });
  }

  try {
    await requireUser(request);
    const { action, collection, id, value, cursor } = await readJson(request);
    if (typeof collection !== "string" || !/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(collection)) {
      return sendJson(response, 400, { error: "اسم مجموعة البيانات غير صالح." });
    }

    const database = getDatabase();
    const table = tableForCollection(collection);

    if (action === "records.list") {
      const offset = Math.max(0, Number.parseInt(cursor || "0", 10) || 0);
      let query = database.from(table).select("*").order("id").range(offset, offset + 99);
      if (table === "app_records") query = query.eq("collection", collection);
      const { data, error } = await query;
      if (error) throw error;
      const records = (data || []).map(row => mapDatabaseRow(collection, row));
      return sendJson(response, 200, {
        records,
        next_cursor: records.length === 100 ? String(offset + 100) : undefined,
      });
    }

    if (action === "records.create") {
      const recordId = randomUUID();
      const { data, error } = await database.from(table).insert(mapInsertRow(collection, recordId, value)).select("*").single();
      if (error) throw error;
      return sendJson(response, 201, mapDatabaseRow(collection, data));
    }

    if (action === "records.replace") {
      if (typeof id !== "string" || !id) return sendJson(response, 400, { error: "معرّف السجل غير صحيح." });
      const row = mapInsertRow(collection, id, value);
      delete row.id;
      let query = database.from(table).update(row).eq("id", id);
      if (table === "app_records") query = query.eq("collection", collection);
      const { data, error } = await query.select("*").maybeSingle();
      if (error) throw error;
      if (!data) return sendJson(response, 404, { error: "السجل غير موجود." });
      return sendJson(response, 200, mapDatabaseRow(collection, data));
    }

    if (action === "records.delete") {
      if (typeof id !== "string" || !id) return sendJson(response, 400, { error: "معرّف السجل غير صحيح." });
      let query = database.from(table).delete().eq("id", id);
      if (table === "app_records") query = query.eq("collection", collection);
      const { data, error } = await query.select("id").maybeSingle();
      if (error) throw error;
      if (!data) return sendJson(response, 404, { error: "السجل غير موجود." });
      return sendJson(response, 200, { id });
    }

    return sendJson(response, 400, { error: "العملية غير مدعومة." });
  } catch (error) {
    return sendError(response, error);
  }
}
