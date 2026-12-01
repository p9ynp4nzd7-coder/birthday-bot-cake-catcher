import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { getGift } from "@/lib/gift.functions";
import { mergeConfig } from "@/lib/gift-config";
import { Experience } from "@/components/gift/Experience";
import { Prelude } from "@/components/gift/Prelude";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ek chhota sa birthday mission 🎂" },
      { name: "description", content: "Tumhare liye ek pagal sa birthday surprise. Kholo aur dekho! 🎉" },
      { property: "og:title", content: "Ek chhota sa birthday mission 🎂" },
      { property: "og:description", content: "Tumhare liye ek pagal sa birthday surprise. Kholo aur dekho! 🎉" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: () => getGift(),
  component: Index,
  errorComponent: () => (
    <div className="safe-screen flex flex-col items-center justify-center gap-4 bg-paper text-center text-ink">
      <div className="text-7xl">🙈</div>
      <p className="font-display text-2xl font-black">Arey! Gift abhi load nahi hua.</p>
      <button className="btn-goofy bg-pop text-paper" onClick={() => location.reload()}>Phir se try karo 🔁</button>
    </div>
  ),
});

function Index() {
  const g = Route.useLoaderData();
  const c = mergeConfig(JSON.parse(g.json));
  const [showPrelude, setShowPrelude] = useState(!g.preludeSeen);
  const finishPrelude = () => {
    document.cookie = "birthday-prelude-complete=1; Path=/; SameSite=Lax";
    setShowPrelude(false);
  };
  return (
    <>
      <Experience c={c} />
      {showPrelude && <Prelude c={c} onComplete={finishPrelude} />}
      {!g.hasPassword && (
        <Link to="/edit" className="fixed bottom-3 right-3 z-50 rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper shadow-lg">
          ✏️ Customize Gift
        </Link>
      )}
    </>
  );
}
