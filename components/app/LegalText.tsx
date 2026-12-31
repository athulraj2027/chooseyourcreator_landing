import type { ReactNode } from "react";

/** "brandName" → "Brand name". */
const label = (name: string) => name.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Variables still unfilled (in a blank template) show as marked blanks. */
function inline(text: string): ReactNode {
  return text.split(/\{\{(\w+)\}\}/g).map((part, i) =>
    i % 2 ? <span key={i} className="rounded bg-pop-soft px-1 font-medium text-pop-dark">{label(part)}</span> : part,
  );
}

/** Agreement wording: "## " heading, "- " bullet, "| label | value |" table row, anything else a paragraph. */
export function LegalText({ body }: { body: string }) {
  const blocks: ReactNode[] = [];
  const lines = body.split("\n").filter((l) => l.trim());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prefix = line.startsWith("- ") ? "- " : line.startsWith("| ") ? "| " : null;
    if (prefix) {
      const group: string[] = [];
      while (lines[i]?.startsWith(prefix)) group.push(lines[i++]);
      i--;
      blocks.push(
        prefix === "- " ? (
          <ul key={i} className="mt-2 list-disc space-y-1.5 pl-5">{group.map((g, n) => <li key={n}>{inline(g.slice(2))}</li>)}</ul>
        ) : (
          // Label above value on phones, side by side from sm:, so nothing scrolls sideways.
          <dl key={i} className="mt-3 border-t border-line">
            {group.map((g, n) => {
              const [k, v] = g.slice(1, -1).split("|").map((c) => c.trim());
              return (
                <div key={n} className="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[14rem_1fr]">
                  <dt className="text-xs font-semibold text-muted sm:text-sm">{k}</dt>
                  <dd>{inline(v ?? "")}</dd>
                </div>
              );
            })}
          </dl>
        ),
      );
    } else if (line.startsWith("## ")) {
      blocks.push(<h3 key={i} className="mt-6 font-semibold">{inline(line.slice(3))}</h3>);
    } else {
      blocks.push(<p key={i} className={line === "BETWEEN" || line === "AND" ? "mt-4 text-center font-semibold" : "mt-3"}>{inline(line)}</p>);
    }
  }
  return <>{blocks}</>;
}

/** A sheet of paper with a centred title; it stays paper in dark mode. */
export function Paper({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <article className="light-scope break-words rounded-sm border border-line bg-white px-5 py-8 text-sm leading-relaxed text-ink shadow-lg sm:px-12 sm:py-12">
      <header className="border-b-2 border-ink pb-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest">ChooseYourCreator</p>
        <h2 className="h-display mt-1 text-lg uppercase sm:text-2xl">{title}</h2>
        {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      </header>
      {children}
    </article>
  );
}
