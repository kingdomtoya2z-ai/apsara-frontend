/** Promotional marquee strip. Duplicated track for a seamless CSS loop. */
export function MarqueeStrip({ messages }) {
  if (!messages?.length) return null;
  const track = [...messages, ...messages];

  return (
    <div className="relative overflow-hidden border-b border-brand-500/25 bg-gradient-to-r from-ink-900 via-[#1e2e4a] to-ink-900 py-3.5">
      <div
        className="pointer-events-none absolute left-0 top-0 h-full w-16 bg-gradient-to-r from-ink-900 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-0 h-full w-16 bg-gradient-to-l from-ink-900 to-transparent"
        aria-hidden="true"
      />
      <div className="flex overflow-hidden">
        <div className="marquee-track whitespace-nowrap" aria-hidden="true">
          {track.map((msg, i) => (
            <span
              key={i}
              className="mx-8 inline-flex items-center gap-2.5 text-[13.5px] font-semibold tracking-wide text-brand-100 sm:text-[15px]"
            >
              <span aria-hidden="true" className="text-brand-400">
                {msg.split(" ")[0]}
              </span>
              <span>{msg.slice(msg.indexOf(" ") + 1)}</span>
            </span>
          ))}
        </div>
      </div>
      {/* Screen readers get the messages once, statically. */}
      <p className="sr-only">{messages.join(". ")}</p>
    </div>
  );
}
