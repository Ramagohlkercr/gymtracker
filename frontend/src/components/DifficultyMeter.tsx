export function DifficultyMeter({ value }: { value: number }) {
  return (
    <span className="difficulty" title={`Dificultad ${value} de 5`}>
      <span className="difficulty-bars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= value ? "on" : undefined} />
        ))}
      </span>
      <span>{value}/5</span>
    </span>
  );
}
