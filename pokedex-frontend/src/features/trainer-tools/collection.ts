type RecordEntry = { id: number; speciesId?: number; regionalNumber?: number | null };

export function collectionProgress(records: RecordEntry[], caught: ReadonlySet<number>, shiny: ReadonlySet<number>, regional = false) {
  const key = (entry: RecordEntry) => regional && entry.regionalNumber != null
    ? `region:${entry.regionalNumber}` : `species:${entry.speciesId || entry.id}`;
  const species = new Set<string>();
  const registered = new Set<string>();
  const shinySpecies = new Set<string>();
  let caughtEntries = 0;
  let shinyEntries = 0;
  for (const entry of records) {
    const speciesKey = key(entry);
    species.add(speciesKey);
    if (caught.has(entry.id)) { registered.add(speciesKey); caughtEntries++; }
    if (shiny.has(entry.id)) { shinySpecies.add(speciesKey); shinyEntries++; }
  }
  return { total: species.size, caught: registered.size, shiny: shinySpecies.size, entries: records.length, caughtEntries, shinyEntries };
}
