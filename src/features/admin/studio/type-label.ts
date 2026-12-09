export function blockTypeMessageKey(type: string): string {
  const camel = type.replace(/_(\w)/g, (_, char: string) => char.toUpperCase());
  return `type${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
}
