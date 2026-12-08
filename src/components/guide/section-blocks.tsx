import {
  Baby,
  Bus,
  Car,
  Carrot,
  ChevronDown,
  ChevronRight,
  Coffee,
  Droplet,
  Euro,
  ExternalLink,
  Footprints,
  Info,
  Leaf,
  Lightbulb,
  Lock,
  PawPrint,
  Phone,
  Recycle,
  Shirt,
  Sparkles,
  Tv,
  UtensilsCrossed,
  Waves,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { visibleBlocks, visibleRows, type Block, type BlockIcon } from "@/lib/blocks";
import { mediaUrl } from "@/lib/guide-view";
import { localizedWithLang } from "@/lib/localized";
import { RichText } from "@/lib/rich-text";

const ICONS: Record<BlockIcon, LucideIcon> = {
  info: Info,
  euro: Euro,
  coffee: Coffee,
  utensils: UtensilsCrossed,
  waves: Waves,
  shirt: Shirt,
  baby: Baby,
  sparkles: Sparkles,
  phone: Phone,
  tv: Tv,
  lock: Lock,
  droplet: Droplet,
  lightbulb: Lightbulb,
  recycle: Recycle,
  carrot: Carrot,
  footprints: Footprints,
  bus: Bus,
  leaf: Leaf,
  car: Car,
  paw: PawPrint,
};

type Props = { blocks: Block[]; locale: Locale; slug: string; placeNames: Record<string, string> };

// Blocs titrés d'une section : cartes simples, ou repliées (listes longues : télévision, indicatifs).
export function SectionBlocks({ blocks, locale, slug, placeNames }: Props) {
  const shown = visibleBlocks(blocks, locale);
  if (shown.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      {shown.map((block, i) => (
        <BlockCard key={i} block={block} locale={locale} slug={slug} placeNames={placeNames} />
      ))}
    </div>
  );
}

function BlockCard({ block, locale, slug, placeNames }: Omit<Props, "blocks"> & { block: Block }) {
  const title = localizedWithLang(block, "title", locale);
  const Icon = block.icon ? ICONS[block.icon] : null;
  const heading = (
    <span className="flex flex-1 items-center gap-3">
      {Icon && (
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-stone text-primary">
          <Icon size={20} strokeWidth={1.75} aria-hidden />
        </span>
      )}
      {title && (
        <span lang={title.lang} className="font-heading text-[22px] leading-tight">
          {title.text}
        </span>
      )}
    </span>
  );
  const content = <BlockContent block={block} locale={locale} slug={slug} placeNames={placeNames} />;

  if (block.collapsible) {
    return (
      <details className="group rounded-2xl bg-surface">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 p-4 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          {heading}
          <ChevronDown size={20} className="shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="px-4 pb-4">{content}</div>
      </details>
    );
  }
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
      {(title || Icon) && <h2 className="flex">{heading}</h2>}
      {content}
    </section>
  );
}

function BlockContent({ block, locale, slug, placeNames }: Omit<Props, "blocks"> & { block: Block }) {
  const body = localizedWithLang(block, "body", locale);
  const rows = visibleRows(block, locale);
  const photoAlt = block.photo ? (localizedWithLang(block.photo, "alt", locale)?.text ?? "") : "";
  const linkLabel = block.link ? localizedWithLang(block.link, "label", locale) : null;
  const places = (block.place_ids ?? []).filter((id) => placeNames[id]);

  return (
    <div className="flex flex-col gap-3">
      {block.photo && (
        <Image
          src={mediaUrl(block.photo.path)}
          alt={photoAlt}
          width={960}
          height={640}
          sizes="(max-width: 640px) 100vw, 600px"
          className="aspect-[3/2] w-full rounded-xl object-cover"
        />
      )}
      {body && <RichText text={body.text} lang={body.lang} />}
      {rows.length > 0 && (
        <dl className="divide-y divide-border">
          {rows.map((row, i) => {
            const label = localizedWithLang(row, "label", locale);
            const value = localizedWithLang(row, "value", locale);
            const shownValue = value?.text ?? row.tel;
            return (
              <div key={i} className="flex items-baseline justify-between gap-4 py-2">
                {label && (
                  <dt lang={label.lang} className="flex-1 text-[15px]">
                    {label.text}
                  </dt>
                )}
                <dd lang={value?.lang} className="max-w-[60%] text-right font-semibold tabular-nums">
                  {row.tel ? (
                    <a
                      href={`tel:${row.tel.replace(/[\s.]/g, "")}`}
                      className="inline-flex min-h-11 items-center gap-2 text-primary underline-offset-4 hover:underline"
                    >
                      <Phone size={16} aria-hidden />
                      {shownValue}
                    </a>
                  ) : (
                    shownValue
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {places.length > 0 && (
        <ul className="flex flex-col gap-2">
          {places.map((id) => (
            <li key={id}>
              <Link
                href={`/g/${slug}/places/${id}`}
                className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border px-4 py-2 font-semibold hover:bg-stone focus-visible:outline-2 focus-visible:outline-primary"
              >
                {placeNames[id]}
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {block.link?.url && linkLabel && (
        <a
          href={block.link.url}
          target="_blank"
          rel="noopener noreferrer"
          lang={linkLabel.lang}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border px-4 font-semibold text-primary hover:bg-stone focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ExternalLink size={16} aria-hidden />
          {linkLabel.text}
        </a>
      )}
    </div>
  );
}
