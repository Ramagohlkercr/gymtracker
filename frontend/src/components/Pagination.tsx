interface Props {
  page: number;
  pages: number;
  total?: number;
  limit?: number;
  limitOptions?: number[];
  onChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
}

export function Pagination({ page, pages, total, limit, limitOptions = [4, 6, 8, 12], onChange, onLimitChange }: Props) {
  if (pages <= 1 && !onLimitChange) return null;
  if (total === 0) return null;

  return (
    <div className="row center pagination">
      {pages > 1 && (
        <>
          <button type="button" className="btn secondary sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            ← Anterior
          </button>
          <span className="muted small">
            Página {page} de {pages}{total !== undefined ? ` (${total} en total)` : ""}
          </span>
          <button type="button" className="btn secondary sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
            Siguiente →
          </button>
        </>
      )}
      {onLimitChange && limit !== undefined && (
        <label className="row small muted" style={{ gap: 6 }}>
          <span>Mostrar</span>
          <select
            aria-label="Cantidad por página"
            style={{ width: "auto", padding: "4px 8px", fontSize: "0.84rem" }}
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            {limitOptions.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
