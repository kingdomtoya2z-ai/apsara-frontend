/**
 * Hero backdrop.
 *
 * A deep navy composition in the apsara of india palette - layered navy with a
 * champagne-gold glow on the right, muted rose low on the left, a fine gold
 * grid and concentric rings behind the emblem panel. Everything here is
 * decorative, so it is hidden from assistive technology and sits behind the
 * hero copy.
 */
export function HeroArt() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden bg-ink-900"
      aria-hidden="true"
    >
      {/* Base wash: layered navy with a warm glow toward the right. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, #0d1727 0%, #17243a 42%, #1f2f4b 72%, #152238 100%)",
        }}
      />

      {/* Champagne gold glow, high on the right behind the emblem. */}
      <div
        className="absolute -right-24 -top-40 size-[660px] rounded-full opacity-75 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(199,166,106,.42) 0%, rgba(199,166,106,0) 68%)",
        }}
      />

      {/* Muted rose glow, low on the left for depth without shouting. */}
      <div
        className="absolute -bottom-56 -left-32 size-[560px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(183,124,135,.34) 0%, rgba(183,124,135,0) 70%)",
        }}
      />

      {/* A quieter bronze glow low-right to balance the composition. */}
      <div
        className="absolute -bottom-40 right-1/4 size-[420px] rounded-full opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(212,176,119,.32) 0%, rgba(212,176,119,0) 70%)",
        }}
      />

      {/* Fine gold grid, masked so it fades into the navy. */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #c7a66a 1px, transparent 1px), linear-gradient(to bottom, #c7a66a 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse 75% 65% at 72% 46%, #000 10%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 65% at 72% 46%, #000 10%, transparent 78%)",
        }}
      />

      {/* Concentric decorative rings, anchored right behind the emblem. */}
      <div className="absolute -right-24 top-1/2 hidden -translate-y-1/2 lg:block">
        <div className="relative grid size-[460px] place-items-center lg:size-[560px] xl:size-[620px]">
          <div className="absolute inset-0 rounded-full border border-brand-500/25" />
          <div className="absolute inset-[10%] rounded-full border border-brand-500/20" />
          <div className="absolute inset-[21%] rounded-full border border-brand-400/30" />
          <div className="absolute inset-[4%] rounded-full border border-rose-300/15" />
          <div
            className="absolute inset-[7%] rounded-full"
            style={{
              background:
                "radial-gradient(circle at 35% 30%, rgba(199,166,106,.22) 0%, rgba(199,166,106,0) 62%)",
            }}
          />
        </div>
      </div>

      {/* Ornamental corner rules, top-left and bottom-right. */}
      <div className="absolute left-6 top-8 hidden h-16 w-16 border-l border-t border-brand-500/35 lg:block" />
      <div className="absolute bottom-8 right-6 hidden h-16 w-16 border-b border-r border-brand-500/30 lg:block" />

      {/* Bottom hairline tying the hero into the marquee strip below. */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-500/50 to-transparent" />
    </div>
  );
}
