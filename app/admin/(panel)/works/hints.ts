/** Autocomplete suggestions for the work form. */
export function hintsFrom(works: { category: string; company: string | null; skills: string[] }[], skillNames: string[]) {
  const uniq = (a: (string | null | undefined)[]) => [...new Set(a.filter((x): x is string => !!x))].sort();
  return {
    categories: uniq(works.map((w) => w.category)),
    companies: uniq(works.map((w) => w.company)),
    skills: uniq([...skillNames, ...works.flatMap((w) => w.skills)]),
  };
}
