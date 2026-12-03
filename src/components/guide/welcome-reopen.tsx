"use client";

import { useTranslations } from "next-intl";
import { curator } from "@/config/brand";
import { CuratorAvatar } from "./curator-avatar";
import { openWelcome } from "./welcome-intro";

// Le portrait de Rémi rouvre son message d'accueil (avec ou sans vidéo, selon le logement).
export function WelcomeReopen({ size, hasVideo }: { size: number; hasVideo: boolean }) {
  const t = useTranslations("Welcome");
  return (
    <button
      type="button"
      onClick={openWelcome}
      aria-label={t(hasVideo ? "reopen" : "reopenNoVideo", { name: curator.name })}
      className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <CuratorAvatar size={size} />
    </button>
  );
}
