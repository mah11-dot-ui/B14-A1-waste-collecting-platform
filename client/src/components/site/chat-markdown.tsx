import type { ReactNode } from "react";

/**
 * Small, dependency-free Markdown renderer for EcoBot replies.
 * It only supports the formatting an assistant actually produces (bold,
 * italic, inline code, links, headings, bullet/numbered lists and code
 * blocks) and builds React nodes - never raw HTML.
 */

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-i${index++}`;

    if (token.startsWith("**")) {
      nodes.push(<strong key={key} className="font-bold text-ink">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`")) {
      nodes.push(
        <code key={key} className="rounded bg-forest/5 px-1 py-0.5 font-mono text-[0.9em] text-forest">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token);
      if (link) {
        nodes.push(
          <a key={key} href={link[2]} target="_blank" rel="noreferrer" className="font-semibold text-moss underline underline-offset-2 hover:text-forest">
            {link[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

type Block =
  | { type: "p" | "h" | "code"; text: string }
  | { type: "ul" | "ol"; items: string[] };

export function ChatMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let codeLines: string[] | null = null;

  const pushText = (type: "p" | "h", text: string) => {
    const last = blocks[blocks.length - 1];
    if (type === "p" && last?.type === "p") {
      // Consecutive plain lines belong to one paragraph.
      last.text += `\n${text}`;
    } else {
      blocks.push({ type, text });
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (codeLines) {
        blocks.push({ type: "code", text: codeLines.join("\n") });
        codeLines = null;
      } else {
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    if (!trimmed) continue;

    const heading = /^#{1,4}\s+(.*)$/.exec(trimmed);
    if (heading) {
      pushText("h", heading[1]);
      continue;
    }

    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bullet) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ul") last.items.push(bullet[1]);
      else blocks.push({ type: "ul", items: [bullet[1]] });
      continue;
    }

    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (numbered) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ol") last.items.push(numbered[1]);
      else blocks.push({ type: "ol", items: [numbered[1]] });
      continue;
    }

    pushText("p", trimmed);
  }

  if (codeLines) blocks.push({ type: "code", text: codeLines.join("\n") });

  return (
    <div className="space-y-1.5">
      {blocks.map((block, i) => {
        if (block.type === "ul" || block.type === "ol") {
          const List = block.type === "ul" ? "ul" : "ol";
          return (
            <List key={i} className={`ml-4 space-y-0.5 ${block.type === "ul" ? "list-disc" : "list-decimal"}`}>
              {block.items.map((item, j) => (
                <li key={j} className="pl-0.5">{renderInline(item, `${i}-${j}`)}</li>
              ))}
            </List>
          );
        }
        if (block.type === "h") {
          return <p key={i} className="pt-0.5 font-bold text-ink">{renderInline(block.text, `${i}`)}</p>;
        }
        if (block.type === "code") {
          return (
            <pre key={i} className="overflow-x-auto rounded-xl bg-forest/5 px-3 py-2 font-mono text-[11.5px] leading-relaxed text-forest">
              {block.text}
            </pre>
          );
        }
        if (block.type === "p") {
          return (
            <p key={i} className="whitespace-pre-line">
              {renderInline(block.text, `${i}`)}
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}
