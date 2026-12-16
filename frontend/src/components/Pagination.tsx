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

  const hasRange = total !== undefined && limit !== undefined && total > 0;
  const from = hasRange ? (page - 1) * limit + 1 : 0;
  const to = hasRange ? Math.min(page * limit, total) : 0;

  return (
    <div className="row center pagination">
      {pages > 1 ? (
        <>
          {pages > 2 && (
            <button
              type="button"
              className="btn secondary sm"
              aria-label="Primera página"
              disabled={page <= 1}
              onClick={() => onChange(1)}
            >
              « Primera
            </button>
          )}
          <button
            type="button"
            className="btn secondary sm"
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
          >
            ← Anterior
          </button>
          <span className="muted small">
            {hasRange ? `Mostrando ${from}–${to} de ${total} · ` : ""}
            Página {page} de {pages}
            {!hasRange && total !== undefined ? ` (${total} en total)` : ""}
          </span>
          <button
            type="button"
            className="btn secondary sm"
            aria-label="Página siguiente"
            disabled={page >= pages}
            onClick={() => onChange(page + 1)}
          >
            Siguiente →
          </button>
          {pages > 2 && (
            <button
              type="button"
              className="btn secondary sm"
              aria-label="Última página"
              disabled={page >= pages}
              onClick={() => onChange(pages)}
            >
              Última »
            </button>
          )}
        </>
      ) : (
        hasRange && (
          <span className="muted small">
            Mostrando {from}–{to} de {total}
          </span>
        )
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
