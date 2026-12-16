import { Fragment, type ReactNode } from "react";

/** Convierte **negrita**, *cursiva* y `código` en nodos React seguros sin dejar asteriscos sueltos. */
function renderInline(text: string): ReactNode[] {
  const tokenRe = /(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;

  const pushPlain = (segment: string) => {
    const cleaned = segment.replace(/\*+/g, "");
    if (cleaned) nodes.push(cleaned);
  };

  for (const match of text.matchAll(tokenRe)) {
    const idx = match.index ?? 0;
    if (idx > last) pushPlain(text.slice(last, idx));
    const token = match[0];
    if (token.startsWith("***") && token.endsWith("***")) {
      nodes.push(<strong key={key++}><em>{token.slice(3, -3)}</em></strong>);
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = idx + token.length;
  }
  if (last < text.length) pushPlain(text.slice(last));
  return nodes;
}

const isBullet = (line: string) => /^\s*[-*•]\s+/.test(line);
const isOrdered = (line: string) => /^\s*\d+\.\s+/.test(line);
const stripBullet = (line: string) => line.replace(/^\s*[-*•]\s+/, "");
const stripOrdered = (line: string) => line.replace(/^\s*\d+\.\s+/, "");
const indentOf = (line: string) => line.match(/^(\s*)/)?.[1].length ?? 0;

/** Renderiza Markdown básico (encabezados, listas anidadas, párrafos y formato inline) sin asteriscos sueltos. */
export function ChatMarkdown({ content }: { content: string }) {
  const normalized = content
    .replace(/\r\n/g, "\n")
    .replace(/\*\*\s*\n+\s*([^\n*]+)\*\*/g, "**$1**");
  const lines = normalized.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={key++} />);
      i++;
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const body = renderInline(heading[2]);
      blocks.push(level <= 2 ? <h4 key={key++}>{body}</h4> : <h5 key={key++}>{body}</h5>);
      i++;
      continue;
    }

    if (isBullet(line)) {
      const baseIndent = indentOf(line);
      const items: ReactNode[] = [];
      while (i < lines.length && isBullet(lines[i])) {
        const sub = indentOf(lines[i]) > baseIndent;
        items.push(
          <li key={items.length} className={sub ? "sub-li" : undefined}>
            {renderInline(stripBullet(lines[i]))}
          </li>,
        );
        i++;
      }
      blocks.push(<ul key={key++}>{items}</ul>);
      continue;
    }

    if (isOrdered(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && isOrdered(lines[i])) {
        const itemText = stripOrdered(lines[i]);
        i++;
        const subItems: ReactNode[] = [];
        while (i < lines.length && isBullet(lines[i])) {
          subItems.push(<li key={subItems.length}>{renderInline(stripBullet(lines[i]))}</li>);
          i++;
        }
        items.push(
          <li key={items.length}>
            {renderInline(itemText)}
            {subItems.length > 0 && <ul>{subItems}</ul>}
          </li>,
        );
      }
      blocks.push(<ol key={key++}>{items}</ol>);
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !isBullet(lines[i]) &&
      !isOrdered(lines[i]) &&
      !/^---+$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={key++}>
        {paraLines.map((pl, idx) => (
          <Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(pl)}
          </Fragment>
        ))}
      </p>,
    );
  }

  return <div className="chat-prose">{blocks}</div>;
}
