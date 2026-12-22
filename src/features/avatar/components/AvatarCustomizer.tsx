import { Check } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { OUTFIT_ORDER, OUTFITS, SKIN_TONE_ORDER, SKIN_TONES } from "../customization/appearance";
import { GLASSES, HAIR_COLORS, HAIR_STYLES, TOPS } from "../customization/wardrobe";
import { PLAYER_LOOK } from "../assets";
import { useAvatarStore } from "../stores/avatarStore";
import { AvatarPreview, type PreviewView } from "./AvatarPreview";

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-9 items-center gap-2 rounded-lg border px-3 py-1.5 text-sm",
        selected ? "border-primary bg-primary/15" : "border-line hover:border-line-strong",
      )}
    >
      {children}
    </button>
  );
}

function Swatch({ color, label, selected, onClick }: { color: string; label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full border-2",
        selected ? "border-primary" : "border-line hover:border-line-strong",
      )}
      style={{ background: color }}
    >
      {selected && (
        <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-background/80 text-foreground">
          <Check className="size-3.5" />
        </span>
      )}
    </button>
  );
}

/**
 * Everything the avatar models offer, with a live preview. The avatar in the world changes at the same time. The current
 * player character is one textured model, so only the preview is shown (PLAYER_LOOK.customizable).
 */
export function AvatarCustomizer() {
  if (!PLAYER_LOOK.customizable) return <FixedCharacter />;
  return <AvatarWardrobe />;
}

function FixedCharacter() {
  const t = useT();
  const [view, setView] = useState<PreviewView>("body");
  return (
    <section aria-labelledby="avatar-heading" className="mt-5">
      <h3 id="avatar-heading" className="text-sm font-semibold">
        {t("world.panel.yourDeveloper")}
      </h3>
      <p className="mt-1 max-w-[70ch] text-sm text-muted">{t("world.panel.fixedCharacter")}</p>
      <div className="mt-3 w-56">
        <AvatarPreview view={view} onView={setView} />
      </div>
    </section>
  );
}

/** The v3 avatar's wardrobe and colours; shown when the worn character is customizable. */
export function AvatarWardrobe() {
  const t = useT();
  const { appearance, details, setOutfit, setSkinTone, setDetails } = useAvatarStore();
  const wardrobe = useWorldStore((s) => s.assets.avatarWardrobe);
  const [view, setView] = useState<PreviewView>("body");
  /** Applies a choice and turns the preview to where it shows. */
  const choose = (where: PreviewView, apply: () => void) => () => {
    apply();
    setView(where);
  };
  return (
    <section aria-labelledby="avatar-heading" className="mt-5">
      <h3 id="avatar-heading" className="text-sm font-semibold">
        {t("world.panel.yourDeveloper")}
      </h3>
      <p className="mt-1 max-w-[70ch] text-sm text-muted">
        Changes apply instantly. Signed in, outfit colours and skin tone are saved to your profile. Everything else is kept on this device.
      </p>
      {wardrobe?.status === "error" && (
        <p role="status" className="mt-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">
          Some items could not be loaded ({wardrobe.message}), so the standard look is shown. Reload the page to try again.
        </p>
      )}
      <div className="mt-3 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-5">
        {/* Stays in view while the choices scroll; not a grid on phones, where its row would end the sticking. */}
        <div className="sticky top-0 z-10 bg-surface-solid py-2 sm:self-start">
          <AvatarPreview view={view} onView={setView} />
        </div>
        <div className="mt-2 grid content-start gap-4">
          <Group legend="Hair">
            {HAIR_STYLES.map(({ id, label }) => (
              <Chip key={id} selected={details.hair === id} onClick={choose("face", () => setDetails({ hair: id }))}>
                {label}
              </Chip>
            ))}
          </Group>
          <Group legend="Hair colour">
            {HAIR_COLORS.map(({ id, label, hex }) => (
              <Swatch key={id} color={hex} label={label} selected={details.hairColor === id} onClick={choose("face", () => setDetails({ hairColor: id }))} />
            ))}
          </Group>
          <Group legend={t("world.panel.skinTone")}>
            {SKIN_TONE_ORDER.map((id, index) => (
              <Swatch
                key={id}
                color={SKIN_TONES[id]}
                label={t("world.panel.skinToneN", { n: index + 1 })}
                selected={appearance.skinTone === id}
                onClick={choose("face", () => setSkinTone(id))}
              />
            ))}
          </Group>
          <Group legend="Glasses">
            {GLASSES.map(({ id, label }) => (
              <Chip key={id} selected={details.glasses === id} onClick={choose("face", () => setDetails({ glasses: id }))}>
                {label}
              </Chip>
            ))}
          </Group>
          <Group legend="Top">
            {TOPS.map(({ id, label }) => (
              <Chip key={id} selected={details.top === id} onClick={choose("body", () => setDetails({ top: id }))}>
                {label}
              </Chip>
            ))}
          </Group>
          <Group legend="Outfit colours">
            {OUTFIT_ORDER.map((id) => (
              <Chip key={id} selected={appearance.outfit === id} onClick={choose("body", () => setOutfit(id))}>
                <span aria-hidden="true" className="flex">
                  <span className="size-3.5 rounded-full border border-white/20" style={{ background: OUTFITS[id].colors.hoodie }} />
                  <span className="-ml-1 size-3.5 rounded-full border border-white/20" style={{ background: OUTFITS[id].colors.accent }} />
                </span>
                {t(`world.outfits.${id}`)}
              </Chip>
            ))}
          </Group>
          <Group legend="Gear">
            <Chip selected={details.backpack} onClick={choose("back", () => setDetails({ backpack: !details.backpack }))}>
              Backpack
            </Chip>
            <Chip selected={details.watch} onClick={choose("body", () => setDetails({ watch: !details.watch }))}>
              Watch
            </Chip>
          </Group>
        </div>
      </div>
    </section>
  );
}
