/**
 * Fills "{name}"-style placeholders. Dictionaries that reach client components
 * cannot hold functions, so their parameterised strings are templates.
 * Plain module: usable from server and client code alike.
 */
export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
