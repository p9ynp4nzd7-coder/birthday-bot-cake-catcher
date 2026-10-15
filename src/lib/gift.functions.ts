import { createServerFn } from "@tanstack/react-start";

const GIFT_ID = "main";

async function hash(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bday-gift:" + text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const getGift = createServerFn({ method: "GET" }).handler(async () => {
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

export const checkPassword = createServerFn({ method: "POST" })
  .inputValidator((input: { password: string }) => input)
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("gifts").select("key_hash").eq("id", GIFT_ID).maybeSingle();
    if (!row?.key_hash) return { ok: true };
    return { ok: row.key_hash === (await hash(input.password)) };
  });
