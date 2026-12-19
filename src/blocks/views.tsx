import { Fragment, type ReactNode } from 'react'
import { parseEmbed } from '@/core/links'
import { fileSize, imageSrcSet, imageUrl, LARGE_IMAGE, mediaUrl, SMALL_IMAGE } from '@/core/media'
import { plainText } from '@/core/rich-text'
import { activePeriod, type Week } from '@/core/settings'
import { formatPrice } from '@/core/shop'
import type { RenderContext } from './context'
import { ContactForm, EmbedPlayer, Slider } from './interactive'
import { LABELS } from './labels'
import { resolveHref } from './links'
import { RichTextView } from './rich-text-view'
import type { Block, BlockOf, BlockType } from './schema'

type ViewProps<T extends BlockType> = { block: BlockOf<T>; ctx: RenderContext }

export function Picture({
  id,
  ctx,
  sizes = '100vw',
  eager = false,
}: {
  id: string | null
  ctx: RenderContext
  sizes?: string
  eager?: boolean
}) {
  const media = id ? ctx.media[id] : undefined
  if (!media) return null
  return (
    <img
      src={imageUrl(media.id, SMALL_IMAGE)}
      srcSet={imageSrcSet(media)}
      sizes={sizes}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      alt={media.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
    />
  )
}

type ButtonValue = { label: string; href: string }

function Buttons({ items, ctx }: { items: ButtonValue[]; ctx: RenderContext }) {
  const visible = items
    .map((item) => ({ ...item, url: resolveHref(item.href, ctx) }))
    .filter((item) => item.label && (item.url || ctx.editing))
  if (visible.length === 0) return null
  return (
    <div className="buttons">
      {visible.map((item, index) => (
        <a
          key={item.label}
          className={index === 0 ? 'btn' : 'btn btn-ghost'}
          href={item.url ?? undefined}
        >
          {item.label}
        </a>
      ))}
    </div>
  )
}

const Title = ({ children }: { children: string }) =>
  children ? <h2 className="title">{children}</h2> : null
const Lead = ({ children }: { children: string }) =>
  children ? <p className="lead">{children}</p> : null

function Hint({ ctx, children }: { ctx: RenderContext; children: ReactNode }) {
  return ctx.editing ? <p className="hint">{children}</p> : null
}

/** Une phrase par élément : le style Plan les décale, les autres les laissent se suivre. */
function HeroTitle({ children }: { children: string }) {
  return (
    <h1>
      {children.split(/(?<=[.!?])\s+/).map((sentence, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: des phrases peuvent se répéter
        <Fragment key={index}>
          {index > 0 && ' '}
          <span>{sentence}</span>
        </Fragment>
      ))}
    </h1>
  )
}

function Hero({ block, ctx }: ViewProps<'hero'>) {
  const hasImage = block.image !== null && ctx.media[block.image] !== undefined
  const layout = hasImage ? block.layout : 'center'
  const facts = block.facts.filter((fact) => fact.value && fact.label)
  return (
    <div className={`hero hero-${layout}`}>
      <div className="hero-text">
        {block.eyebrow && <p className="eyebrow">{block.eyebrow}</p>}
        {block.title && <HeroTitle>{block.title}</HeroTitle>}
        <Lead>{block.text}</Lead>
        <Buttons items={[block.primary, block.secondary]} ctx={ctx} />
        {facts.length > 0 && (
          <dl className="facts">
            {facts.map((fact) => (
              <div key={fact.value + fact.label}>
                <dt>{fact.value}</dt>
                <dd>{fact.label}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {hasImage && layout !== 'center' && (
        <div className="hero-image">
          <Picture
            id={block.image}
            ctx={ctx}
            eager
            sizes={layout === 'cover' ? '100vw' : '(min-width: 800px) 50vw, 100vw'}
          />
        </div>
      )}
    </div>
  )
}

function Text({ block, ctx }: ViewProps<'text'>) {
  if (plainText(block.body) === '')
    return <Hint ctx={ctx}>Texte vide : écris dans le panneau.</Hint>
  return <RichTextView doc={block.body} ctx={ctx} />
}

function ImageBlock({ block, ctx }: ViewProps<'image'>) {
  if (!block.image) return <Hint ctx={ctx}>Choisis une image.</Hint>
  return (
    <figure className={`figure figure-${block.size}`}>
      <Picture id={block.image} ctx={ctx} sizes="(min-width: 1100px) 1100px, 100vw" />
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  )
}

function Gallery({ block, ctx }: ViewProps<'gallery'>) {
  return (
    <>
      <Title>{block.title}</Title>
      {block.images.length === 0 && <Hint ctx={ctx}>Ajoute des photos.</Hint>}
      <div className="gallery">
        {block.images.map((id) => (
          <a key={id} href={imageUrl(id, LARGE_IMAGE)}>
            <Picture id={id} ctx={ctx} sizes="(min-width: 800px) 33vw, 50vw" />
          </a>
        ))}
      </div>
    </>
  )
}

function SliderBlock({ block, ctx }: ViewProps<'slider'>) {
  return (
    <>
      <Title>{block.title}</Title>
      {block.images.length === 0 ? (
        <Hint ctx={ctx}>Ajoute des images.</Hint>
      ) : (
        <Slider labels={LABELS[ctx.locale]}>
          {block.images.map((id) => (
            <div className="slide" key={id}>
              <Picture id={id} ctx={ctx} sizes="(min-width: 1100px) 1100px, 100vw" />
            </div>
          ))}
        </Slider>
      )}
    </>
  )
}

function Columns({ block, ctx }: ViewProps<'columns'>) {
  return (
    <>
      <Title>{block.title}</Title>
      <div className={`columns columns-${block.columns.length}`}>
        {block.columns.map((column, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: les colonnes n'ont pas d'identifiant
          <div key={index}>
            <Picture id={column.image} ctx={ctx} sizes="(min-width: 800px) 50vw, 100vw" />
            <RichTextView doc={column.body} ctx={ctx} />
          </div>
        ))}
      </div>
    </>
  )
}

function Cta({ block, ctx }: ViewProps<'cta'>) {
  return (
    <div className={block.form ? 'cta cta-form' : 'cta'}>
      <div>
        <Title>{block.title}</Title>
        <Lead>{block.text}</Lead>
      </div>
      {block.form && (
        <ContactForm
          labels={LABELS[ctx.locale]}
          disabled={ctx.editing}
          short
          submit={block.primary.label}
        />
      )}
      <Buttons
        items={block.form ? [block.secondary] : [block.primary, block.secondary]}
        ctx={ctx}
      />
    </div>
  )
}

function Video({ block, ctx }: ViewProps<'video'>) {
  const media = block.media ? ctx.media[block.media] : undefined
  if (!media) return <Hint ctx={ctx}>Choisis une vidéo.</Hint>
  return (
    <figure className="figure">
      {/* biome-ignore lint/a11y/useMediaCaption: sous-titres non gérés en V1 */}
      <video controls preload="metadata" src={mediaUrl(media)} />
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  )
}

function Audio({ block, ctx }: ViewProps<'audio'>) {
  const media = block.media ? ctx.media[block.media] : undefined
  return (
    <>
      <Title>{block.title}</Title>
      {media ? (
        // biome-ignore lint/a11y/useMediaCaption: sous-titres non gérés en V1
        <audio controls preload="none" src={mediaUrl(media)} />
      ) : (
        <Hint ctx={ctx}>Choisis un fichier audio.</Hint>
      )}
    </>
  )
}

function EmbedBlock({ block, ctx }: ViewProps<'embed'>) {
  const embed = parseEmbed(block.url)
  if (!embed) return <Hint ctx={ctx}>Colle une adresse YouTube, Vimeo ou SoundCloud.</Hint>
  return (
    <figure className="figure">
      <EmbedPlayer
        key={embed.src}
        embed={embed}
        title={block.caption}
        labels={LABELS[ctx.locale]}
      />
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  )
}

function Pdf({ block, ctx }: ViewProps<'pdf'>) {
  const media = block.media ? ctx.media[block.media] : undefined
  if (!media) return <Hint ctx={ctx}>Choisis un PDF.</Hint>
  return (
    <div className="card pdf">
      <div>
        <h3>{block.title || media.name}</h3>
        {block.text && <p>{block.text}</p>}
      </div>
      <a className="btn" href={mediaUrl(media)} target="_blank" rel="noopener">
        {LABELS[ctx.locale].openPdf} (PDF, {fileSize(media.size)})
      </a>
    </div>
  )
}

function Faq({ block }: ViewProps<'faq'>) {
  return (
    <>
      <Title>{block.title}</Title>
      <div className="faq">
        {block.items
          .filter((item) => item.question)
          .map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
      </div>
    </>
  )
}

function Steps({ block, ctx }: ViewProps<'steps'>) {
  return (
    <>
      <Title>{block.title}</Title>
      <ol className="steps">
        {block.items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: les étapes n'ont pas d'identifiant
          <li key={index}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <Picture id={item.image} ctx={ctx} sizes="(min-width: 800px) 25vw, 100vw" />
          </li>
        ))}
      </ol>
    </>
  )
}

function Cards({ block, ctx }: ViewProps<'cards'>) {
  return (
    <>
      <Title>{block.title}</Title>
      <Lead>{block.intro}</Lead>
      <div className="grid">
        {block.items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: les cartes n'ont pas d'identifiant
          <article className="card" key={index}>
            <Picture id={item.image} ctx={ctx} sizes="(min-width: 800px) 33vw, 100vw" />
            <h3>{item.title}</h3>
            {item.text && <p>{item.text}</p>}
            <Buttons items={[item.button]} ctx={ctx} />
          </article>
        ))}
      </div>
    </>
  )
}

function Offers({ block, ctx }: ViewProps<'offers'>) {
  return (
    <>
      <Title>{block.title}</Title>
      <Lead>{block.intro}</Lead>
      <div className="grid">
        {block.items.map((item, index) => (
          <article
            // biome-ignore lint/suspicious/noArrayIndexKey: les offres n'ont pas d'identifiant
            key={index}
            className={item.highlighted ? 'card offer offer-top' : 'card offer'}
          >
            <h3>{item.name}</h3>
            {item.price && <p className="price">{item.price}</p>}
            {item.text && <p>{item.text}</p>}
            {item.features && (
              <ul>
                {item.features
                  .split('\n')
                  .filter((feature) => feature.trim())
                  .map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
              </ul>
            )}
            <Buttons items={[item.button]} ctx={ctx} />
          </article>
        ))}
      </div>
    </>
  )
}

const EMPTY_COLLECTION = {
  SERVICE: 'Aucune prestation publiée pour le moment.',
  PROJECT: 'Aucune réalisation publiée pour le moment.',
  POST: 'Aucune actualité publiée pour le moment.',
}

export const formatDate = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(
    new Date(iso),
  )

function Collection({ block, ctx }: ViewProps<'collection'>) {
  const items = ctx.items.filter((item) => item.type === block.source).slice(0, block.limit)
  if (items.length === 0) return <Hint ctx={ctx}>{EMPTY_COLLECTION[block.source]}</Hint>
  return (
    <>
      <Title>{block.title}</Title>
      <div className={`grid grid-${block.source.toLowerCase()}`}>
        {items.map((item) => (
          <article className="card card-link" key={item.id}>
            <Picture id={item.cover} ctx={ctx} sizes="(min-width: 800px) 33vw, 100vw" />
            {(item.type === 'POST' || item.terms.length > 0) && (
              <p className="meta">
                {[item.type === 'POST' ? formatDate(item.date, ctx.locale) : '', ...item.terms]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            <h3>
              <a href={item.path}>{item.title}</a>
            </h3>
            {item.excerpt && <p>{item.excerpt}</p>}
            <span className="more" aria-hidden="true">
              {LABELS[ctx.locale].readMore} →
            </span>
          </article>
        ))}
      </div>
    </>
  )
}

function Products({ block, ctx }: ViewProps<'products'>) {
  const products = ctx.products.slice(0, block.limit)
  if (products.length === 0)
    return <Hint ctx={ctx}>Aucun produit en vente, ou boutique fermée. Masqué en attendant.</Hint>
  return (
    <>
      <Title>{block.title}</Title>
      <ul className="rail">
        <li className="rail-all">
          <a href="/boutique">Toute la boutique</a>
        </li>
        {products.map((product) => (
          <li className="card card-link" key={product.id}>
            <Picture id={product.photo} ctx={ctx} sizes="14rem" />
            <h3>
              <a href={product.path}>{product.name}</a>
            </h3>
            <p className="rail-price">
              {formatPrice(product.priceCents)}
              {product.soldOut && ' · Épuisé'}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}

function Team({ block, ctx }: ViewProps<'team'>) {
  const { team } = ctx.settings
  if (team.length === 0) return <Hint ctx={ctx}>Ajoute des personnes dans « Mon activité ».</Hint>
  return (
    <>
      <Title>{block.title}</Title>
      <div className="grid">
        {team.map((person) => (
          <article className="card person" key={person.name}>
            <Picture id={person.photo} ctx={ctx} sizes="(min-width: 800px) 25vw, 100vw" />
            <h3>{person.name}</h3>
            {person.role && <p className="meta">{person.role}</p>}
            {person.bio && <p>{person.bio}</p>}
          </article>
        ))}
      </div>
    </>
  )
}

function Reviews({ block, ctx }: ViewProps<'reviews'>) {
  const { reviews } = ctx.settings
  if (reviews.length === 0)
    return <Hint ctx={ctx}>Ajoute de vrais avis dans « Mon activité ». Masqué en attendant.</Hint>
  return (
    <>
      <Title>{block.title}</Title>
      <div className="grid">
        {reviews.map((review) => (
          <figure className="card review" key={`${review.author}${review.text}`}>
            <blockquote>{review.text}</blockquote>
            <figcaption>
              {review.author}
              {review.source && ` · ${review.source}`}
            </figcaption>
            {/* Une capture d'écran ne doit jamais faire passer un avis de démonstration pour vrai. */}
            {ctx.settings.demo && <p className="review-sample">Exemple</p>}
          </figure>
        ))}
      </div>
    </>
  )
}

function WeekTable({ week, ctx }: { week: Week; ctx: RenderContext }) {
  const labels = LABELS[ctx.locale]
  return (
    <dl className="hours">
      {week.map((slots, index) => (
        <div key={labels.days[index]}>
          <dt>{labels.days[index]}</dt>
          <dd>
            {slots.length === 0
              ? labels.closed
              : slots.map((slot) => `${slot.from} – ${slot.to}`).join(', ')}
          </dd>
        </div>
      ))}
    </dl>
  )
}

const todayInParis = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())

function Hours({ block, ctx }: ViewProps<'hours'>) {
  const { hours } = ctx.settings
  const labels = LABELS[ctx.locale]
  if (ctx.editing && hours.week.every((day) => day.length === 0))
    return <Hint ctx={ctx}>Saisis tes horaires dans « Mon activité ». Masqué en attendant.</Hint>
  const today = todayInParis()
  const current = activePeriod(hours, today)
  const upcoming = hours.periods.filter((period) => period.from > today)
  const range = (period: { from: string; to: string }) =>
    `${labels.from} ${formatDate(period.from, ctx.locale)} ${labels.to} ${formatDate(period.to, ctx.locale)}`
  return (
    <>
      <Title>{block.title}</Title>
      {current ? (
        <>
          <p className="notice">
            <strong>{current.label}</strong> {range(current)}
          </p>
          {current.closed ? <p>{labels.closed}</p> : <WeekTable week={current.week} ctx={ctx} />}
        </>
      ) : (
        <WeekTable week={hours.week} ctx={ctx} />
      )}
      {hours.note && <p>{hours.note}</p>}
      {upcoming.map((period) => (
        <p className="notice" key={period.label + period.from}>
          <strong>{period.label}</strong> {range(period)}
          {period.closed && ` : ${labels.closed}`}
        </p>
      ))}
    </>
  )
}

function Contact({ block, ctx }: ViewProps<'contact'>) {
  const { business, name } = ctx.settings
  const address = [business.address, `${business.postalCode} ${business.city}`.trim()].filter(
    Boolean,
  )
  const query = encodeURIComponent([business.address, business.postalCode, business.city].join(' '))
  return (
    <>
      <Title>{block.title}</Title>
      <address className="contact">
        <strong>{name}</strong>
        {address.map((part) => (
          <span key={part}>{part}</span>
        ))}
        {business.phone && (
          <a href={`tel:${business.phone.replace(/[^+\d]/g, '')}`}>{business.phone}</a>
        )}
        {business.email && <a href={`mailto:${business.email}`}>{business.email}</a>}
        {block.showMapLink && business.city && (
          <a
            href={`https://www.openstreetmap.org/search?query=${query}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {LABELS[ctx.locale].openMap}
          </a>
        )}
      </address>
    </>
  )
}

function Form({ block, ctx }: ViewProps<'form'>) {
  return (
    <>
      <Title>{block.title}</Title>
      <Lead>{block.text}</Lead>
      <ContactForm labels={LABELS[ctx.locale]} disabled={ctx.editing} />
    </>
  )
}

function Buy({ block, ctx }: ViewProps<'buy'>) {
  if (!block.url && !ctx.editing) return null
  return (
    <article className="card buy">
      <Picture id={block.image} ctx={ctx} sizes="(min-width: 800px) 50vw, 100vw" />
      <div>
        <h2>{block.name}</h2>
        {block.price && <p className="price">{block.price}</p>}
        {block.text && <p>{block.text}</p>}
        {block.url ? (
          <a className="btn" href={block.url} rel="noopener">
            {block.label}
          </a>
        ) : (
          <Hint ctx={ctx}>Colle un lien de paiement Stripe pour activer le bouton.</Hint>
        )}
      </div>
    </article>
  )
}

const VIEWS: { [T in BlockType]: (props: ViewProps<T>) => ReactNode } = {
  hero: Hero,
  text: Text,
  image: ImageBlock,
  gallery: Gallery,
  slider: SliderBlock,
  columns: Columns,
  cta: Cta,
  video: Video,
  audio: Audio,
  embed: EmbedBlock,
  pdf: Pdf,
  faq: Faq,
  steps: Steps,
  cards: Cards,
  offers: Offers,
  collection: Collection,
  products: Products,
  team: Team,
  reviews: Reviews,
  hours: Hours,
  contact: Contact,
  form: Form,
  buy: Buy,
}

/** Blocs qui disparaissent du site tant qu'ils n'ont rien à montrer. */
function isEmpty(block: Block, ctx: RenderContext): boolean {
  if (ctx.editing) return false
  if (block.type === 'reviews') return ctx.settings.reviews.length === 0
  if (block.type === 'team') return ctx.settings.team.length === 0
  if (block.type === 'collection') return !ctx.items.some((item) => item.type === block.source)
  if (block.type === 'products') return ctx.products.length === 0
  if (block.type === 'hours') {
    const { week, note, periods } = ctx.settings.hours
    const today = todayInParis()
    return (
      !note &&
      !periods.some((period) => period.to >= today) &&
      week.every((day) => day.length === 0)
    )
  }
  if (block.type === 'image') return block.image === null
  if (block.type === 'gallery' || block.type === 'slider') return block.images.length === 0
  if (block.type === 'buy') return block.url === ''
  if (block.type === 'embed') return block.url === ''
  if (block.type === 'pdf' || block.type === 'audio' || block.type === 'video')
    return block.media === null
  return false
}

const isVisible = (block: Block, ctx: RenderContext): boolean =>
  (!block.hidden || ctx.editing) && !isEmpty(block, ctx)

export type Side = 'left' | 'right'

/**
 * Place les blocs en demi-largeur deux par deux. Un bloc sans voisin visible
 * reprend toute la largeur : jamais de moitié de page vide.
 */
export function pairBlocks(blocks: Block[], ctx: RenderContext): Map<string, Side> {
  const sides = new Map<string, Side>()
  const visible = blocks.filter((block) => isVisible(block, ctx))
  for (let index = 0; index < visible.length - 1; index++) {
    const [left, right] = [visible[index], visible[index + 1]]
    if (left?.width !== 'half' || right?.width !== 'half') continue
    sides.set(left.id, 'left').set(right.id, 'right')
    index++
  }
  return sides
}

type BlockViewProps = { block: Block; ctx: RenderContext; side?: Side }

export function BlockView({ block, ctx, side }: BlockViewProps) {
  if (!isVisible(block, ctx)) return null
  const View = VIEWS[block.type] as (props: { block: Block; ctx: RenderContext }) => ReactNode
  return (
    <section
      className={`block block-${block.type} bg-${block.background}${side ? ` side side-${side}` : ''}`}
    >
      <div className="wrap">
        <View block={block} ctx={ctx} />
      </div>
    </section>
  )
}
