import type { LogEntry, Notice } from '../domain/types';

const KIND_LABEL = { siivoojalle: 'Siivoojalle', asiakkaalle: 'Asiakkaalle', soitto: 'Soitto' } as const;

interface Props {
  notices: Notice[];
  log: LogEntry[];
  onToggle: (id: string) => void;
}

export function NoticesPanel({ notices, log, onToggle }: Props) {
  const pending = notices.filter((n) => !n.done).length;
  return (
    <div className="bottom">
      <section className="card">
        <h3>
          Lähetettävät ilmoitukset <span className="count">{pending}</span>
        </h3>
        <p className="muted">Demo ei lähetä viestejä. Luonnokset syntyvät automaattisesti muutoksista.</p>
        {notices.length === 0 ? (
          <p className="muted">Ei ilmoituksia.</p>
        ) : (
          <ul className="notices">
            {notices.map((n) => (
              <li key={n.id} className={n.done ? 'done' : ''}>
                <label>
                  <input type="checkbox" checked={n.done} onChange={() => onToggle(n.id)} />
                  <span className={`kind kind--${n.kind}`}>{KIND_LABEL[n.kind]}</span>
                  <strong>{n.to}</strong>
                </label>
                <p>{n.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card">
        <h3>Tapahtumaloki</h3>
        <ul className="log">
          {log.map((l, i) => (
            <li key={i}>
              <time>{l.time}</time> {l.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
