import React from "react";

function renderParagraphBlock(block: string, key: string) {
  const trimmed = block.trim();
  if (!trimmed) return null;

  if (/^###\s/.test(trimmed)) {
    return <h4 key={key}>{trimmed.replace(/^###\s/, "")}</h4>;
  }
  if (/^##\s/.test(trimmed)) {
    return <h3 key={key}>{trimmed.replace(/^##\s/, "")}</h3>;
  }
  if (/^#\s/.test(trimmed)) {
    return <h2 key={key}>{trimmed.replace(/^#\s/, "")}</h2>;
  }

  const lines = trimmed.split("\n");
  const isUnorderedList = lines.every((line) => /^\s*[-*]\s+/.test(line));
  if (isUnorderedList) {
    return (
      <ul key={key}>
        {lines.map((line, index) => (
          <li key={`${key}-li-${index}`}>{line.replace(/^\s*[-*]\s+/, "")}</li>
        ))}
      </ul>
    );
  }

  const isOrderedList = lines.every((line) => /^\s*\d+[.)]\s+/.test(line));
  if (isOrderedList) {
    return (
      <ol key={key}>
        {lines.map((line, index) => (
          <li key={`${key}-li-${index}`}>{line.replace(/^\s*\d+[.)]\s+/, "")}</li>
        ))}
      </ol>
    );
  }

  return <p key={key}>{trimmed}</p>;
}

export default function ArticleContent({ body }: { body: string }) {
  const parts = body.split(/(```[\s\S]*?```)/g).filter((part) => part.trim());

  return (
    <div className="article-reading-body">
      {parts.map((part, partIndex) => {
        if (part.startsWith("```")) {
          const code = part
            .replace(/^```[^\n]*\n?/, "")
            .replace(/```$/, "")
            .replace(/\s+$/, "");

          return (
            <pre key={`code-${partIndex}`}>
              <code>{code}</code>
            </pre>
          );
        }

        return part
          .split(/\n{2,}/)
          .map((block, blockIndex) =>
            renderParagraphBlock(block, `p-${partIndex}-${blockIndex}`),
          );
      })}
    </div>
  );
}
