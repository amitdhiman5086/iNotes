const PARAGRAPH_BREAK = /\n\s*\n/;
const SENTENCE_END = /(?<=[.!?])\s+/;

function hardSplit(text: string, max: number): string[] {
  const pieces: string[] = [];
  let current = "";
  for (const sentence of text.split(SENTENCE_END)) {
    if (current && current.length + sentence.length + 1 > max) {
      pieces.push(current);
      current = "";
    }
    if (sentence.length > max) {
      for (let at = 0; at < sentence.length; at += max) {
        pieces.push(sentence.slice(at, at + max));
      }
      continue;
    }
    current = current ? `${current} ${sentence}` : sentence;
  }
  if (current) pieces.push(current);
  return pieces;
}

/**
 * Splits raw notes into parts of at most `max` characters, breaking between
 * paragraphs where possible so each part keeps whole thoughts together.
 */
export function splitNotes(text: string, max: number): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= max) return [trimmed];

  const parts: string[] = [];
  let current = "";
  for (const paragraph of trimmed.split(PARAGRAPH_BREAK)) {
    const chunk = paragraph.trim();
    if (!chunk) continue;
    if (chunk.length > max) {
      if (current) parts.push(current);
      current = "";
      parts.push(...hardSplit(chunk, max));
      continue;
    }
    if (current && current.length + chunk.length + 2 > max) {
      parts.push(current);
      current = "";
    }
    current = current ? `${current}\n\n${chunk}` : chunk;
  }
  if (current) parts.push(current);
  return parts;
}
