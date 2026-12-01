export type PresetAvatar = {
  id: string;
  label: string;
  url: string;
};

const BG_PALETTE = "e0e4ff,d2f7f2,f4f2ff,ffdbcf";

export function buildDicebearUrl(style: string, seed: string): string {
  const safeSeed = encodeURIComponent(seed.trim() || "vexly");
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${safeSeed}&backgroundColor=${BG_PALETTE}&radius=50`;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  { id: "not-1", label: "Estudio", url: buildDicebearUrl("notionists", "Alex") },
  { id: "not-2", label: "Curioso", url: buildDicebearUrl("notionists", "Sofia") },
  { id: "not-3", label: "Creativo", url: buildDicebearUrl("notionists", "Mateo") },
  { id: "adv-1", label: "Aventura", url: buildDicebearUrl("adventurer", "Luna") },
  { id: "adv-2", label: "Explorador", url: buildDicebearUrl("adventurer", "Leo") },
  { id: "adv-3", label: "Brújula", url: buildDicebearUrl("adventurer", "Valeria") },
  { id: "lor-1", label: "Lectura", url: buildDicebearUrl("lorelei", "Clara") },
  { id: "lor-2", label: "Enfoque", url: buildDicebearUrl("lorelei", "Hugo") },
  { id: "bot-1", label: "IA Bot", url: buildDicebearUrl("bottts-neutral", "Vexly") },
  { id: "bot-2", label: "Spark", url: buildDicebearUrl("bottts-neutral", "Cobalt") },
  { id: "thm-1", label: "Mint", url: buildDicebearUrl("thumbs", "Mint") },
  { id: "fun-1", label: "Energía", url: buildDicebearUrl("fun-emoji", "Streak") },
];

const RANDOM_STYLES = [
  "notionists",
  "adventurer",
  "lorelei",
  "bottts-neutral",
  "thumbs",
  "fun-emoji",
] as const;

export function generateRandomAvatarUrl(): string {
  const style = RANDOM_STYLES[Math.floor(Math.random() * RANDOM_STYLES.length)];
  const seed = `vexly-${Math.random().toString(36).slice(2, 8)}`;
  return buildDicebearUrl(style, seed);
}
