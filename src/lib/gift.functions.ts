import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

const GIFT_ID = "main";
const MAX_BIRTHDAY_VIDEO_BYTES = 50 * 1024 * 1024;

async function hash(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bday-gift:" + text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isPhotoUploadPasswordValid(storedHash: string | null | undefined, providedHash: string) {
  return !!storedHash && storedHash === providedHash;
}

export function isAllowedBirthdayVideo(contentType: string, size: number) {
  return (contentType === "video/mp4" || contentType === "video/webm") && Number.isInteger(size) && size > 0 && size <= MAX_BIRTHDAY_VIDEO_BYTES;
}

export const getGift = createServerFn({ method: "GET" }).handler(async () => {
  const cookie = getRequestHeader("cookie") ?? "";
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("gifts")
    .select("data, key_hash, updated_at")
    .eq("id", GIFT_ID)
    .maybeSingle();
  if (error) throw new Error("Gift load nahi ho paya");
  return {
    json: JSON.stringify(data?.data ?? null),
    hasPassword: !!data?.key_hash,
    updatedAt: data?.updated_at ?? null,
    preludeSeen: cookie.split(";").some((part) => part.trim() === "birthday-prelude-complete=1"),
  };
});

export const saveGift = createServerFn({ method: "POST" })
  .inputValidator((input: { password: string; data: unknown }) => {
    if (!input || typeof input.password !== "string" || input.password.length < 4)
      throw new Error("Password must be at least 4 characters");
    if (JSON.stringify(input.data ?? {}).length > 200_000) throw new Error("Content too large");
    return input;
  })
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const h = await hash(input.password);
    const { data: row, error: readErr } = await supabaseAdmin
      .from("gifts")
      .select("key_hash")
      .eq("id", GIFT_ID)
      .maybeSingle();
    if (readErr) throw new Error("Could not reach the server. Try again.");
    if (row?.key_hash && row.key_hash !== h) throw new Error("Wrong creator password.");
    const { error } = await supabaseAdmin.from("gifts").upsert({
      id: GIFT_ID,
      data: input.data as never,
      key_hash: h,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Saving failed. Try again.");
    return { ok: true, savedAt: new Date().toISOString() };
  });

export const createBirthdayVideoUpload = createServerFn({ method: "POST" })
  .inputValidator((input: { password: string; contentType: string; size: number }) => {
    if (!input || typeof input.password !== "string" || input.password.length < 4) throw new Error("Set your creator password first (min 4 characters).");
    if (!isAllowedBirthdayVideo(input.contentType, input.size)) throw new Error("Choose an MP4 or WebM video up to 50 MB.");
    return input;
  })
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error: readErr } = await supabaseAdmin.from("gifts").select("key_hash").eq("id", GIFT_ID).maybeSingle();
    if (readErr) throw new Error("Could not reach the server. Try again.");
    if (!row?.key_hash) throw new Error("Save your creator password before uploading the reaction video.");
    if (!isPhotoUploadPasswordValid(row.key_hash, await hash(input.password))) throw new Error("Wrong creator password.");
    const ext = input.contentType === "video/webm" ? "webm" : "mp4";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { data, error } = await supabaseAdmin.storage.from("gift-photos").createSignedUploadUrl(path);
    if (error || !data?.token) throw new Error("Could not prepare the video upload. Try again.");
    return { path, token: data.token, url: `/photo/${path}` };
  });

export const checkPassword = createServerFn({ method: "POST" })
  .inputValidator((input: { password: string }) => input)
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("gifts").select("key_hash").eq("id", GIFT_ID).maybeSingle();
    if (!row?.key_hash) return { ok: true };
    return { ok: row.key_hash === (await hash(input.password)) };
  });

/** Creator-only photo upload. Stored privately; served through /photo/<id>. */
export const uploadPhoto = createServerFn({ method: "POST" })
  .inputValidator((input: { password: string; dataUrl: string }) => {
    if (!input || typeof input.password !== "string" || input.password.length < 4) throw new Error("Set your creator password first (min 4 characters).");
    if (typeof input.dataUrl !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(input.dataUrl)) throw new Error("Only JPG, PNG or WebP photos.");
    if (input.dataUrl.length > 4_000_000) throw new Error("Photo too large.");
    return input;
  })
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error: readErr } = await supabaseAdmin.from("gifts").select("key_hash").eq("id", GIFT_ID).maybeSingle();
    if (readErr) throw new Error("Could not reach the server. Try again.");
    if (!row?.key_hash) throw new Error("Save your creator password before uploading photos.");
    if (!isPhotoUploadPasswordValid(row.key_hash, await hash(input.password))) throw new Error("Wrong creator password.");
    const [, type = "jpeg", b64 = ""] = /^data:image\/(\w+);base64,(.*)$/.exec(input.dataUrl) ?? [];
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const ext = type === "png" ? "png" : type === "webp" ? "webp" : "jpg";
    const name = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabaseAdmin.storage.from("gift-photos").upload(name, bytes, { contentType: `image/${type}` });
    if (error) throw new Error("Upload failed. Try again.");
    return { url: `/photo/${name}` };
  });
