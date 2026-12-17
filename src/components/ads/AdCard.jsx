import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  Clock,
  Heart,
  MapPin,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { sortByAdType } from "@/lib/adSort";
import { adHref, imageUrls, parseServices, slugify } from "@/lib/slug";
import { AdTypeBadge, Badge } from "@/components/ui/Badge";
import {
  WhatsAppButton,
  CallButton,
  TelegramButton,
} from "@/components/contact/ContactActions";
import { isExpiredAd, showsListingContact } from "@/lib/adRules";
import { AdminAdEditButton } from "@/components/admin/AdminAdEditButton";

/**
 * Ad card used across search results and related profiles.
 *
 * The card is vertical at every width: photo on top, then title, location,
 * description, details and a clear "View profile" button. On phones the photo
 * keeps a 4:3 crop so the description and buttons stay close to the fold; on
 * laptop-and-up it uses the previous wider 16:10 editorial crop suited to the
 * two-per-row listing grid.
 *
 * Free-ad rules (carried over unchanged):
 *   - no photo, so a branded placeholder keeps the card footprint stable
 *   - no contact buttons, so the whole card is one tap target
 *
 * Contact buttons appear on Premium cards only. Golden ads hold a number for
 * their own profile but do not advertise it across a results page; Free ads
 * have none. Premium pays for boosted placement, so it is the one type that
 * gets the direct action in the listing. Telegram joins the row when the
 * advertiser supplied a handle.
 *
 * The whole card is clickable through a single stretched <Link>. The overlay
 * sits at z-10 and the contact row is lifted to z-20, so tapping a contact
 * button triggers that button and tapping anywhere else opens the profile.
 */
export function AdCard({
  product,
  priority = false,
  className,
  servicesCount = 3,
  adminEdit = false,
}) {
  if (!product) return null;

  const href = adHref(product);
  const expired = isExpiredAd(product);
  const isFree = String(product.adType || "free").toLowerCase() === "free";
  // Free ads never show a photo, and expired ads are served without one until
  // they are renewed. The image list is only read for live paid ads.
  const images = isFree || expired ? [] : imageUrls(product);
  const cover = images[0] || null;
  const services = parseServices(product.services);
  const area = product.location || product.city;
  const region = product.location ? product.city : product.state;
  const showContact = !expired && showsListingContact(product.adType);

  return (
    <article
      className={cn(
        "group surface relative flex flex-col overflow-hidden transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)]",
        className,
      )}
    >
      {/* ---- Photo ----
          The aspect ratio lives on this wrapper, never on the <Image>.
          next/image with `fill` emits inline `position:absolute; inset:0;
          height:100%`, which overrides any height class and resolves against
          this element's height - with no height here the photo collapsed to
          0px. */}
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-ink-900 md:aspect-[16/10]">
        {cover ? (
          <Image
            src={cover}
            alt={product.title || "Profile photo"}
            fill
            sizes="(max-width: 415px) 100vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            priority={priority}
            loading={priority ? undefined : "lazy"}
          />
        ) : (
          <NoPhoto expired={expired} isFree={isFree} />
        )}

        {/* A gentle bottom wash keeps the photo-count chip legible without
            dimming the face itself. */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/45 via-transparent to-transparent"
          aria-hidden="true"
        />

        <div className="pointer-events-none absolute left-2.5 top-2.5 z-20 flex flex-col items-start gap-1">
          <AdTypeBadge adType={product.adType} />
          {expired ? (
            <Badge tone="neutral" size="sm">
              Expired
            </Badge>
          ) : null}
        </div>

        {images.length > 1 ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-ink-900/65 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
            <Camera className="size-3" aria-hidden="true" />
            {images.length}
          </span>
        ) : null}
      </div>

      {/* ---- Content ---- */}
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2x text-[15.5px] font-bold leading-snug text-ink-900 sm:text-[16.5px]">
          {product.title || "Profile"}
        </h3>

        {area ? (
          <p className="mt-1.5 flex items-center gap-1 text-[12px] font-medium text-ink-500">
            <MapPin className="size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
            <span className="truncate">
              {area}
              {region ? (
                <span className="text-ink-400"> · {region}</span>
              ) : null}
            </span>
          </p>
        ) : null}

        {product.about ? (
          <p className="mt-2 line-clamp-3x text-[12.5px] leading-relaxed text-ink-500 sm:line-clamp-2x">
            {product.about}
          </p>
        ) : null}

        <ul className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {product.age ? (
            <li>
              <Badge tone="neutral" size="sm" className="gap-1">
                <UserRound
                  className="size-3 shrink-0 text-ink-400"
                  aria-hidden="true"
                />
                <strong className="font-bold">{product.age}</strong>&nbsp;yrs
              </Badge>
            </li>
          ) : null}

          {services.slice(0, servicesCount).map((svc) => (
            <li key={svc}>
              <Badge tone="neutral" size="sm">
                {svc}
              </Badge>
            </li>
          ))}
          {services.length > servicesCount ? (
            <li>
              <Badge tone="neutral" size="sm">
                +{services.length - servicesCount}
              </Badge>
            </li>
          ) : null}
        </ul>

        <div className="mt-auto flex flex-col gap-2.5 pt-4 md:flex-row md:items-center md:justify-between">
          <span className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] bg-ink-900 px-4 text-[13px] font-semibold text-white transition-colors group-hover:bg-brand-500 group-hover:text-ink-900 md:h-10 md:w-auto">
            View profile
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </span>

          {showContact || adminEdit ? (
            <div className="relative z-20 flex items-center justify-end gap-1.5">
              {showContact ? (
                <>
                  <CallButton
                    number={product.contact}
                    title={product.title}
                    iconOnly
                  />
                  <WhatsAppButton
                    number={product.whatsapp}
                    title={product.title}
                    iconOnly
                  />
                  {product.telegram ? (
                    <TelegramButton
                      number={product.telegram}
                      title={product.title}
                      iconOnly
                    />
                  ) : null}
                </>
              ) : null}
              {adminEdit ? (
                <AdminAdEditButton adId={product._id} title={product.title} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Whole-card click target. Above the content, below the buttons. */}
      <Link
        href={href}
        className="absolute inset-0 z-10 rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
        aria-label={`View ${product.title || "profile"}${product.city ? ` in ${product.city}` : ""}`}
      >
        <span className="sr-only">
          {product.title}
          {product.city ? ` — ${product.city}` : ""}
        </span>
      </Link>
    </article>
  );
}

/**
 * Branded no-photo state.
 *
 * A grey "No photo" box made a Free ad look broken next to paid photography.
 * This keeps the same footprint but reads as part of the brand, and says why
 * there is no picture without pretending the ad itself is unavailable.
 */
function NoPhoto({ expired, isFree }) {
  return (
    <div className="relative grid size-full place-items-center overflow-hidden bg-ink-900">
      <div
        className="absolute -right-8 -top-10 size-32 rounded-full bg-brand-500/20 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-10 -left-8 size-28 rounded-full bg-rose-500/15 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="absolute inset-3 rounded-full border border-brand-500/20"
        aria-hidden="true"
      />
      <div
        className="absolute inset-7 rounded-full border border-brand-500/10"
        aria-hidden="true"
      />
      <span className="relative flex flex-col items-center gap-1.5 text-brand-200/85">
        {expired ? (
          <Clock className="size-5" aria-hidden="true" />
        ) : (
          <Heart className="size-5" aria-hidden="true" />
        )}
        <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em]">
          {expired ? "Expired" : isFree ? "Free listing" : "apsara of india"}
        </span>
      </span>
    </div>
  );
}

/** Kept as the rail-facing name; the card is now the same at every size. */
export function AdCardHorizontal({ product, className }) {
  return <AdCard product={product} className={className} />;
}

/**
 * The list of ad cards.
 *
 * One card on a phone, two from 416px and two per row all the way through
 * laptop and desktop widths, so each ad row gets the room to breathe. Cards are
 * always vertical: the photo leads and the actions sit underneath, which gives
 * each listing a clear View profile target on mobile as well as desktop.
 *
 * Ordering happens here, at the one component every grid goes through, rather
 * than at each call site - it is exactly the kind of rule that gets applied to
 * two of them. Because AdGrid is a server component the HTML is already in
 * this order, so it does not wait on the client.
 */
export function AdGrid({
  products,
  className,
  priorityCount = 4,
  order = "adType",
  adminEdit = false,
}) {
  // `order="none"` is for the "Latest first" option, where the list arrives
  // sorted by date and re-sorting it would undo the user's choice.
  const list = order === "none" ? products || [] : sortByAdType(products);

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 xs:grid-cols-2 md:gap-6",
        className,
      )}
    >
      {list.map((product, i) => (
        <AdCard
          key={product._id}
          product={product}
          priority={i < priorityCount}
          adminEdit={adminEdit}
        />
      ))}
    </div>
  );
}

/** Pill grid of every city, for the "Cities we cover" band. */
export function CityPillGrid({ cities, limit, className }) {
  const list = limit ? cities.slice(0, limit) : cities;
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
        className,
      )}
    >
      {list.map((city) => (
        <li key={`${city.stateName}-${city.name}`}>
          <Link
            href={`/call-girls/${slugify(city.name)}`}
            className="flex h-10 items-center justify-center rounded-[10px] border border-brand-200 bg-brand-50 px-2 text-center text-[12.5px] font-semibold text-brand-700 transition-colors hover:border-brand-500 hover:bg-brand-500 hover:text-ink-900"
          >
            <span className="truncate">{city.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
