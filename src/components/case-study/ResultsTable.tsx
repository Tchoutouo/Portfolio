type Row = { model: string; value: string };

type Props = { caption: string; modelLabel: string; rows: Row[] };

/**
 * Tableau des résultats par modèle (CaseStudy.dc.html). La page ne passe que les lignes qui
 * ont une valeur ; sans ligne, pas de tableau. La colonne « F1 » est celle de la maquette.
 */
export function ResultsTable({ caption, modelLabel, rows }: Props) {
  if (rows.length === 0) return null;
  return (
    // Défile seul sur un écran étroit : focalisable pour défiler au clavier.
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full min-w-80 border-collapse text-[16px]">
        <caption className="pb-2.5 text-left text-[14px] text-muted">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="border-b border-fg py-3 text-left text-[14px] font-medium text-muted">
              {modelLabel}
            </th>
            <th scope="col" className="border-b border-fg py-3 text-right text-[14px] font-medium text-muted">
              F1
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.model}>
              <th scope="row" className="border-b border-border py-4 text-left font-normal">
                {row.model}
              </th>
              <td className="border-b border-border py-4 text-right text-muted">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
