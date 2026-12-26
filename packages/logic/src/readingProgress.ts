export function splitWords(text: string): string[] {
  return text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

export function editDistance(a: string[], b: string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  a.forEach((letter, i) => {
    const next = [i + 1];
    b.forEach((other, j) => {
      next.push(Math.min(row[j + 1]! + 1, next[j]! + 1, row[j]! + (letter === other ? 0 : 1)));
    });
    row = next;
  });
  return row[b.length]!;
}

function soundsLike(said: string, wanted: string | undefined): boolean {
  if (!wanted) return false;
  const letters = [...wanted];
  return editDistance([...said], letters) <= Math.floor(letters.length / 3);
}

export function countReadWords(line: string, heard: string, alreadyRead = 0): number {
  const wanted = splitWords(line);
  return splitWords(heard).reduce((read, said) => {
    if (soundsLike(said, wanted[read])) return read + 1;
    if (soundsLike(said, wanted[read + 1])) return read + 2;
    return read;
  }, alreadyRead);
}
