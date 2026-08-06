import { FILM_SIMS } from "../lib/filmsims";

interface FilmDialProps {
  selected: string;
  thumbs: Record<string, string>;
  onSelect: (id: string) => void;
}

export function FilmDial({ selected, thumbs, onSelect }: FilmDialProps) {
  return (
    <nav className="dial" aria-label="Film simulations">
      <div className="dial-track">
        {FILM_SIMS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`dial-item${s.id === selected ? " is-on" : ""}`}
            aria-pressed={s.id === selected}
            onClick={() => onSelect(s.id)}
          >
            <span className="dial-idx">{s.index}</span>
            {thumbs[s.id] ? (
              <img className="dial-thumb" src={thumbs[s.id]} alt="" />
            ) : (
              <span className="dial-thumb-ph">{s.short}</span>
            )}
            <span className="dial-name">{s.name}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
