import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const url = Deno.env.get("SUPABASE_URL") || "";
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const service = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function respond(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function validEmail(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validUsername(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9_-]{3,50}$/.test(value);
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i++) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}

function validRedirect(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const target = new URL(value);
    const local = target.hostname === "localhost" || target.hostname === "127.0.0.1";
    return !target.username && !target.password &&
      (target.protocol === "https:" || (local && target.protocol === "http:"));
  } catch {
    return false;
  }
}

function publicClient(token?: string) {
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
}

function bearerToken(request: Request) {
  return (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
}

async function requireAdmin(request: Request) {
  const token = bearerToken(request);
  if (!token) return null;
  const { data, error } = await publicClient(token).auth.getUser(token);
  if (error || !data.user) return null;
  const { data: profile, error: profileError } = await service
    .from("profiles")
    .select("role,active")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  return profile && profile.active && profile.role === "admin" ? profile : null;
}

async function sendInvite(
  email: string,
  username: string,
  role: "admin" | "panitia",
  redirectTo: string,
) {
  const { data: existing, error: lookupError } = await service
    .from("profiles")
    .select("user_id")
    .ilike("email", email)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) throw new Error("Email tersebut sudah memiliki akun BALAP.");

  const { data: existingUsername, error: usernameError } = await service
    .from("profiles")
    .select("user_id")
    .eq("username", username)
    .maybeSingle();
  if (usernameError) throw usernameError;
  if (existingUsername) throw new Error("Username tersebut sudah digunakan.");

  const { data, error } = await service.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { balap_role: role, balap_username: username },
  });
  if (error) throw error;

  const { error: profileError } = await service.from("profiles").insert({
    user_id: data.user.id,
    email,
    username,
    role,
    active: false,
    invite_pending: true,
  });
  if (profileError) {
    console.error("Could not create BALAP profile for invited auth user", profileError.message);
    throw profileError;
  }
  return { username, role };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") return respond(405, { error: "Metode tidak diizinkan." });
  if (!url || !anonKey || !serviceRoleKey) {
    return respond(503, { error: "Konfigurasi Supabase Edge Function belum lengkap." });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return respond(400, { error: "Format permintaan tidak valid." });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return respond(400, { error: "Format permintaan tidak valid." });
  }

  try {
    if (body.action === "status") {
      const [profiles, claims] = await Promise.all([
        service.from("profiles").select("user_id", { count: "exact", head: true }),
        service.from("initial_admin_claims").select("singleton", { count: "exact", head: true }),
      ]);
      if (profiles.error) throw profiles.error;
      if (claims.error) throw claims.error;
      return respond(200, {
        setup_required: profiles.count === 0 && claims.count === 0,
      });
    }

    if (body.action === "setup") {
      const setupSecret = Deno.env.get("BALAP_SETUP_SECRET") || "";
      if (!setupSecret || typeof body.setupSecret !== "string" ||
          !constantTimeEqual(body.setupSecret, setupSecret)) {
        return respond(403, { error: "Kunci pembuatan admin awal salah." });
      }
      if (!validEmail(body.email) || !validUsername(body.username) || !validRedirect(body.redirectTo)) {
        return respond(422, { error: "Email, username, atau alamat tautan undangan tidak valid." });
      }
      const email = body.email.trim().toLowerCase();
      const { data: claimed, error: claimError } = await service.rpc("claim_initial_admin", {
        p_email: email,
      });
      if (claimError) throw claimError;
      if (!claimed) return respond(409, { error: "Admin awal sudah diundang." });
      try {
        const user = await sendInvite(email, body.username, "admin", body.redirectTo);
        return respond(201, { ok: true, user });
      } catch (error) {
        const { error: releaseError } = await service.rpc("release_initial_admin_claim", {
          p_email: email,
        });
        if (releaseError) console.error("Could not release initial-admin claim", releaseError.message);
        throw error;
      }
    }

    if (body.action === "activate_invite") {
      const token = bearerToken(request);
      if (!token) return respond(401, { error: "Sesi undangan tidak ditemukan." });
      const { data, error } = await publicClient(token).auth.getUser(token);
      if (error || !data.user || !data.user.email_confirmed_at) {
        return respond(403, { error: "Buka tautan undangan dari email terlebih dahulu." });
      }
      const { data: profile, error: profileError } = await service
        .from("profiles")
        .select("invite_pending")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile || !profile.invite_pending) {
        return respond(409, { error: "Undangan ini tidak menunggu aktivasi." });
      }
      const { error: updateError } = await service.from("profiles")
        .update({ active: true, invite_pending: false })
        .eq("user_id", data.user.id);
      if (updateError) throw updateError;
      return respond(200, { ok: true });
    }

    if (body.action === "list_users" || body.action === "invite_user") {
      const admin = await requireAdmin(request);
      if (!admin) return respond(403, { error: "Hanya admin yang dapat mengelola akun." });

      if (body.action === "list_users") {
        const { data, error } = await service.from("profiles")
          .select("user_id,email,username,role,active,invite_pending")
          .order("created_at");
        if (error) throw error;
        return respond(200, {
          items: data.map((item) => ({
            user_id: item.user_id,
            email: item.email,
            username: item.username,
            peran: item.role,
            aktif: item.active,
            menunggu: item.invite_pending,
          })),
        });
      }

      if (!validEmail(body.email) || !validUsername(body.username) || !validRedirect(body.redirectTo) ||
          !["admin", "panitia"].includes(String(body.role))) {
        return respond(422, { error: "Email, username, peran, atau alamat undangan tidak valid." });
      }
      const user = await sendInvite(
        body.email.trim().toLowerCase(),
        body.username,
        body.role as "admin" | "panitia",
        body.redirectTo,
      );
      return respond(201, { ok: true, user });
    }

    return respond(404, { error: "Aksi tidak dikenal." });
  } catch (error) {
    console.error("staff-access request failed", error instanceof Error ? error.message : "unknown error");
    if (error instanceof Error && error.message.startsWith("Email tersebut")) {
      return respond(409, { error: error.message });
    }
    if (error instanceof Error && error.message.startsWith("Username tersebut")) {
      return respond(409, { error: error.message });
    }
    return respond(500, { error: "Permintaan gagal diproses oleh Supabase." });
  }
});
