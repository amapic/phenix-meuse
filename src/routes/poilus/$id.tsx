import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { fetchPoilus, fetchPoiluById, type Poilu } from "../../lib/poilus";
import { DOCUMENT_GROUPS, getPoiluDocuments } from "../../lib/documents";

export const Route = createFileRoute("/poilus/$id")({
  head: () => ({
    meta: [
      { title: "Poilu — Mémoire en Meuse" },
      {
        name: "description",
        content:
          "Découvrez la biographie d'un soldat tombé en Meuse pendant la Première Guerre mondiale.",
      },
    ],
  }),
  component: PoiluDetailPage,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-frost px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-foreground">404</h1>
        <h2 className="font-display mt-4 text-2xl font-semibold text-foreground">
          Poilu non trouvé
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Ce poilu n'existe pas dans l'annuaire.
        </p>
        <div className="mt-6">
          <a
            href="/poilus"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour à l'annuaire
          </a>
        </div>
      </div>
    </div>
  );
}

function PlaceholderAvatar({ name }: { name: string }) {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 360;
  }
  
  return (
    <div
      className="h-full w-full flex items-center justify-center text-4xl font-mono text-white font-semibold"
      style={{
        background: `linear-gradient(135deg, hsl(${h}, 60%, 45%), hsl(${h}, 60%, 35%))`,
      }}
    >
      {name.charAt(0)}
    </div>
  );
}

function Monogram() {
  return (
    <div className="grid size-8 place-items-center rounded-full bg-primary/90">
      <span className="font-mono text-[10px] tracking-widest text-primary-foreground">M</span>
    </div>
  );
}

/** Isotope : grille filtrable de tous les documents et images du poilu. */
function DocumentGallery({ poilu }: { poilu: Poilu }) {
  const all = useMemo(() => getPoiluDocuments(poilu), [poilu]);
  const [filter, setFilter] = useState<string>("Tout");
  const [lightbox, setLightbox] = useState<number | null>(null);

  // Catégories présentes pour ce poilu, dans l'ordre d'affichage voulu.
  const groupCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of all) counts.set(d.group, (counts.get(d.group) ?? 0) + 1);
    const ordered = DOCUMENT_GROUPS.filter((g) => counts.has(g)).map((g) => ({
      label: g,
      count: counts.get(g) as number,
    }));
    // Catégories inattendues (futurs libellés) ajoutées à la fin.
    for (const [label, count] of counts) {
      if (!DOCUMENT_GROUPS.includes(label as (typeof DOCUMENT_GROUPS)[number])) {
        ordered.push({ label, count });
      }
    }
    return ordered;
  }, [all]);

  const items = useMemo(
    () => (filter === "Tout" ? all : all.filter((d) => d.group === filter)),
    [all, filter],
  );

  // Loupe : zoom x2,5 ancré au point cliqué, déplacement en glissant.
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0 });

  const resetZoom = () => {
    setZoomed(false);
    setOrigin({ x: 50, y: 50 });
  };

  const goTo = (delta: number) => {
    resetZoom();
    setLightbox((i) => (i === null ? null : (i + delta + items.length) % items.length));
  };

  const handleImagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { active: true, moved: false, startX: e.clientX, startY: e.clientY };
  };

  const handleImagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || !zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    setOrigin((o) => ({
      x: Math.min(100, Math.max(0, o.x - (dx / rect.width) * 100)),
      y: Math.min(100, Math.max(0, o.y - (dy / rect.height) * 100)),
    }));
    drag.startX = e.clientX;
    drag.startY = e.clientY;
  };

  const handleImagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    drag.active = false;
    if (drag.moved) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!zoomed) {
      setOrigin({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      });
      setZoomed(true);
    } else {
      resetZoom();
    }
  };

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        resetZoom();
        setLightbox(null);
      }
      if (event.key === "ArrowRight") goTo(1);
      if (event.key === "ArrowLeft") goTo(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox === null, items.length]);

  if (all.length === 0) return null;

  const selectFilter = (value: string) => {
    setFilter(value);
    setLightbox(null);
  };

  const current = lightbox !== null ? items[lightbox] : undefined;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="border-t border-border pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              Documents &amp; archives
            </h2>
            <p className="mt-2 text-sm text-muted">
              Toutes les pièces réunies sur {poilu.nom} — cliquez sur une image pour l'agrandir.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              key="tout"
              type="button"
              onClick={() => selectFilter("Tout")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                filter === "Tout"
                  ? "bg-foreground text-background"
                  : "bg-foreground/10 text-foreground hover:bg-foreground/20"
              }`}
            >
              Tout ({all.length})
            </button>
            {groupCounts.map((g) => (
              <button
                key={g.label}
                type="button"
                onClick={() => selectFilter(g.label)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  filter === g.label
                    ? "bg-foreground text-background"
                    : "bg-foreground/10 text-foreground hover:bg-foreground/20"
                }`}
              >
                {g.label} ({g.count})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 columns-2 gap-4 sm:columns-3 lg:columns-4 [&>*]:mb-4">
          {items.map((item, idx) => (
            <button
              key={item.url}
              type="button"
              onClick={() => setLightbox(idx)}
              className="group block w-full break-inside-avoid overflow-hidden rounded-xl border border-border bg-card text-left transition-shadow hover:shadow-md"
            >
              <img
                src={item.url}
                alt={item.name}
                loading="lazy"
                className="w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="block truncate px-3 py-2 text-xs text-muted">{item.name}</span>
            </button>
          ))}
        </div>
      </div>

      {current && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4"
          onClick={() => {
            resetZoom();
            setLightbox(null);
          }}
        >
          <button
            type="button"
            aria-label="Précédent"
            onClick={(e) => {
              e.stopPropagation();
              goTo(-1);
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-foreground/80 px-3 py-2 text-background transition-colors hover:bg-foreground"
          >
            ←
          </button>
          <figure
            className="flex max-h-full max-w-4xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="max-h-[80vh] overflow-hidden rounded-lg shadow-2xl"
              style={{
                cursor: zoomed ? "grab" : "zoom-in",
                touchAction: "none",
              }}
              onPointerDown={handleImagePointerDown}
              onPointerMove={handleImagePointerMove}
              onPointerUp={handleImagePointerUp}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
            >
              <img
                src={current.url}
                alt={current.name}
                draggable={false}
                className="max-h-[80vh] w-auto max-w-full select-none object-contain"
                style={{
                  transform: zoomed ? "scale(2.5)" : "scale(1)",
                  transformOrigin: `${origin.x}% ${origin.y}%`,
                  transition: dragRef.current.active ? "none" : "transform 0.2s ease-out",
                }}
              />
            </div>
            <figcaption className="text-xs text-muted">
              {current.name} · {current.group} · {lightbox! + 1}/{items.length}
              {zoomed ? " · glissez pour déplacer, cliquez pour dézoomer" : " · cliquez pour zoomer"}
            </figcaption>
          </figure>
          <button
            type="button"
            aria-label="Suivant"
            onClick={(e) => {
              e.stopPropagation();
              goTo(1);
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-foreground/80 px-3 py-2 text-background transition-colors hover:bg-foreground"
          >
            →
          </button>
          <button
            type="button"
            aria-label={zoomed ? "Dézoomer" : "Zoomer"}
            title={zoomed ? "Dézoomer" : "Zoomer"}
            onClick={(e) => {
              e.stopPropagation();
              if (zoomed) resetZoom();
              else setZoomed(true);
            }}
            className="absolute left-4 top-4 rounded-full bg-foreground/80 p-2.5 text-background transition-colors hover:bg-foreground"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.5" y2="16.5" />
              {zoomed && <line x1="8" y1="11" x2="14" y2="11" />}
            </svg>
          </button>
          <button
            type="button"
            aria-label="Fermer"
            onClick={() => {
              resetZoom();
              setLightbox(null);
            }}
            className="absolute right-4 top-4 rounded-full bg-foreground/80 px-3 py-1.5 text-sm text-background transition-colors hover:bg-foreground"
          >
            ✕
          </button>
        </div>
      )}
    </section>
  );
}

function PoiluDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [poilu, setPoilu] = useState<Poilu | null | undefined>(undefined);
  const [poilus, setPoilus] = useState<Poilu[]>([]);

  useEffect(() => {
    setPoilu(undefined);
    fetchPoiluById(id)
      .then(setPoilu)
      .catch(() => setPoilu(null));
    fetchPoilus()
      .then(setPoilus)
      .catch(() => setPoilus([]));
  }, [id]);

  if (poilu === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-frost">
        <p className="text-muted">Chargement…</p>
      </div>
    );
  }

  if (!poilu) {
    return <NotFound />;
  }

  const yearOfDeath = poilu.deces.split("-")[0];
  const yearOfBirth = poilu.naissance?.toString() ?? "—";

  // Find other poilus (excluding current one) for "discover more" section
  const otherPoilus = poilus.filter(p => p.id !== poilu.id).slice(0, 3);

  return (
    <div className="min-h-screen bg-frost font-body text-foreground antialiased">
      {/* Nav */}
      <header className="sticky top-0 z-40 px-4 pt-4">
        <nav className="glass mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-5 py-3">
          <a href="/" className="flex items-center gap-3">
            <Monogram />
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold italic tracking-tight">
                Mémoire en Meuse
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                Annuaire des poilus
              </p>
            </div>
          </a>
          <div className="flex items-center gap-3">
            <a
              href="/poilus"
              className="hidden rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90 md:inline-block"
            >
              Retour à l'annuaire
            </a>
          </div>
        </nav>
      </header>

      {/* Breadcrumb */}
      <section className="mx-auto max-w-6xl px-4 pt-12">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          <a href="/poilus" className="text-primary hover:text-primary/80">Annuaire</a> › {poilu.nom}
        </p>
      </section>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-2 md:items-start">
          <div className="animate-rise md:order-2">
            <div className="aspect-square overflow-hidden rounded-3xl bg-muted">
              {poilu.photo ? (
                <img
                  src={poilu.photo}
                  alt={`Portrait de ${poilu.nom}`}
                  className="h-full w-full object-cover grayscale sepia-[.25]"
                />
              ) : (
                <PlaceholderAvatar name={poilu.nom} />
              )}
            </div>
            <p className="mt-3 text-xs text-muted">
              Portrait de {poilu.nom}
            </p>
          </div>

          <div className="animate-rise md:order-1 [animation-delay:120ms]">
            <h1 className="font-display text-5xl leading-tight font-semibold tracking-tight">
              {poilu.nom}
            </h1>
            <p className="mt-6 text-lg text-foreground/80 text-pretty max-w-[50ch]">
              {poilu.resume}
            </p>

            {poilu.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {poilu.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Facts Section */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="glass grid grid-cols-1 gap-4 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Naissance</p>
            <p className="mt-2 font-mono text-lg font-semibold">{yearOfBirth}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Décès</p>
            <p className="mt-2 font-mono text-lg font-semibold">{yearOfDeath} · {poilu.lieu}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Département</p>
            <p className="mt-2 font-mono text-lg font-semibold">{poilu.departement_deces}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Unité</p>
            <p className="mt-2 font-mono text-lg font-semibold">{poilu.regiment}</p>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="mx-auto max-w-3xl px-4 py-12">
        <article className="space-y-8">
          {poilu.sections.map((section, idx) => (
            <div key={idx}>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                {section[0]}
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-foreground/85">
                {section[1]}
              </p>
            </div>
          ))}

          {poilu.glossaire && poilu.glossaire.length > 0 && (
            <div className="mt-12 border-t border-border pt-12">
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                Glossaire
              </h2>
              <div className="mt-6 space-y-4">
                {poilu.glossaire.map((item, idx) => (
                  <div key={idx}>
                    <p className="font-semibold text-foreground">{item[0]}</p>
                    <p className="mt-1 text-sm text-foreground/75">{item[1]}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
      </section>

      {/* Documents (isotope) */}
      <DocumentGallery poilu={poilu} />

      {/* Discover More */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="border-t border-border pt-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight mb-8">
            Découvrir d'autres biographies
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            {otherPoilus.map((other) => (
              <a
                key={other.id}
                href={`/poilus/${other.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:shadow-lg hover:-translate-y-1"
              >
                <div className="h-32 w-full overflow-hidden bg-muted">
                  {other.photo ? (
                    <img
                      src={other.photo}
                      alt={`Portrait de ${other.nom}`}
                      className="h-full w-full object-cover grayscale sepia-[.25] transition-all group-hover:grayscale-0"
                    />
                  ) : (
                    <div
                      className="h-full w-full flex items-center justify-center text-lg font-mono text-white font-semibold"
                      style={{
                        background: `linear-gradient(135deg, hsl(${((other.nom.charCodeAt(0) * 31) % 360)}, 60%, 45%), hsl(${((other.nom.charCodeAt(0) * 31) % 360)}, 60%, 35%))`,
                      }}
                    >
                      {other.nom.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="flex-1 p-3">
                  <p className="font-display font-semibold text-foreground text-sm">{other.nom}</p>
                  <p className="text-xs text-muted">
                    {other.naissance} – {other.deces.split('-')[0]}
                  </p>
                </div>
              </a>
            ))}
          </div>
          <a
            href="/poilus"
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors font-medium"
          >
            ← Rechercher toutes les biographies
          </a>
        </div>
      </section>
    </div>
  );
}
