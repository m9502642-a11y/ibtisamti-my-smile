import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import accountPinHandler from "../api/account-pin.js";
import dataHandler from "../api/data.js";
import loginHandler from "../api/login.js";
import logoutHandler from "../api/logout.js";
import sessionHandler from "../api/session.js";
import usersHandler from "../api/users.js";

const supabaseUrl = defineSecret("SUPABASE_URL");
const supabaseServiceRoleKey = defineSecret("SUPABASE_SERVICE_ROLE_KEY");
const appSessionSecret = defineSecret("APP_SESSION_SECRET");

const options = {
  region: "us-central1",
  secrets: [supabaseUrl, supabaseServiceRoleKey, appSessionSecret],
};

const asFunction = handler => onRequest(options, (request, response) => handler(request, response));

export const login = asFunction(loginHandler);
export const logout = asFunction(logoutHandler);
export const session = asFunction(sessionHandler);
export const data = asFunction(dataHandler);
export const users = asFunction(usersHandler);
export const accountPin = asFunction(accountPinHandler);
