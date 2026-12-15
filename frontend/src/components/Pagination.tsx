interface Props {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pages, onChange }: Props) {
  if (pages <= 1) return null;
  return (
    <div className="row center pagination">
      <button className="btn secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Anterior</button>
      <span>Página {page} de {pages}</span>
      <button className="btn secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Siguiente →</button>
    </div>
  );
}
