import { useEffect, useRef, useState } from 'react';
import { content } from '../../data/content';
import type { AskAnswer, ChangeEntry, DeadlineItem, EventItem, PlaceItem } from '../../data/content';
import { go, initialParam, initialSurface } from '../../lib/nav';
import './d2.css';

const SURFACES = ['today', 'map', 'week', 'friday', 'deadlines', 'changes', 'guides', 'guide', 'ask', 'answer'];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function checkedLine(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `Checked ${MONTHS[m - 1]} ${d}, ${y}`;
}
function fullDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[m - 1]} ${d}, ${y}`;
}

function statusKind(word: string): string {
  const w = word.toLowerCase();
  if (w.includes('full') || w.includes('closed')) return 'closed';
  if (w.includes('fill') || w.includes('waitlist')) return 'filling';
  if (w.includes('correct') || w.includes('changed')) return 'corrected';
  if (w.includes('not confirmed') || w.includes('could not') || w.includes('not re-checked')) return 'unknown';
  if (w.includes('open') || w.includes('coming')) return 'open';
  return 'unknown';
}

function StatusWord({ word, date }: { word: string; date?: string }) {
  return (
    <span className="d2-statusword">
      <span className={`d2-dot d2-dot-${statusKind(word)}`} aria-hidden="true" />
      <span className="d2-statusword-text">{word}</span>
      {date ? <span className="d2-statusword-date">{date}</span> : null}
    </span>
  );
}

/* ---------------- Time Row (canonical unit) ---------------- */

function TimeRow({
  ev, expanded, onToggle, onClear, quiet,
}: {
  ev: EventItem;
  expanded: boolean;
  onToggle: () => void;
  onClear?: () => void;
  quiet?: boolean;
}) {
  return (
    <div className={`d2-timerow${quiet ? ' d2-timerow-quiet' : ''}`}>
      <button type="button" className="d2-timerow-main" aria-expanded={expanded} onClick={onToggle}>
        <span className="d2-timerow-time">{ev.time ?? 'All day'}</span>
        <span className="d2-timerow-body">
          <span className="d2-timerow-name">{ev.name}</span>
          <span className="d2-timerow-place">{ev.place}{ev.ageFit ? ` · ${ev.ageFit}` : ''}</span>
          <span className="d2-timerow-meta">
            <StatusWord word={ev.registrationStatus} />
            <span className="d2-checked">{checkedLine(ev.checkedDate)}</span>
          </span>
        </span>
        <span className="d2-expand-label">{expanded ? 'Close' : 'Details'}</span>
      </button>
      {expanded ? (
        <div className="d2-timerow-detail">
          {ev.note ? <p className="d2-detail-text">{ev.note}</p> : <p className="d2-detail-text">No further detail was stated in the source read.</p>}
          <p className="d2-detail-text d2-detail-muted">Status in the source: {ev.verificationStatus}. Source {ev.sourceId}.</p>
          {onClear ? (
            <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" onClick={onClear}>Mark done</button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function useExpand() {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  return { open, toggle };
}

/* ---------------- Today ---------------- */

function TodaySurface({
  goSurface, followed, toggleFollow, openAnswer,
}: {
  goSurface: (s: string) => void;
  followed: Set<string>;
  toggleFollow: (k: string) => void;
  openAnswer: (id: string) => void;
}) {
  const t = content.today;
  const { open, toggle } = useExpand();
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [askText, setAskText] = useState('');
  const clear = (id: string) => setCleared((p) => new Set(p).add(id));
  const shortlist = t.shortlist.filter((e) => !cleared.has(e.id));
  const past = t.shortlist.find((e) => e.id === 'evt-2026-11-30-family-storytime');
  const allDay = shortlist.filter((e) => e.time === null);
  const morning = shortlist.filter((e) => e.time !== null && e.id !== 'evt-2026-11-30-council');
  const evening = shortlist.filter((e) => e.id === 'evt-2026-11-30-council');
  const allCleared = shortlist.length === 0;
  const dlKey = `deadline:${t.deadlineWarningLine.deadlineId}`;
  const followedPlaces = content.mapPlaces.filter((p) => followed.has(`place:${p.id}`));
  const followedDeadlines = content.deadlines.items.filter((d) => followed.has(`deadline:${d.id}`));

  const submitAsk = () => {
    const q = askText.toLowerCase();
    if (q.includes('tree')) openAnswer('ask-tree-removal');
    else if (q.includes('fence')) openAnswer('ask-fence-partial');
    else if (q.includes('daycare') || q.includes('waitlist') || q.includes('preschool')) openAnswer('ask-daycare-waitlist');
    else goSurface('ask');
  };

  return (
    <div className="d2-surface d2-today">
      <div className="d2-today-rail">
        <div className="d2-masthead">
          <p className="d2-eyebrow">The Composed Day · Dunwoody</p>
          <h1 className="d2-display-l">Monday, November 30</h1>
          <p className="d2-stamp">{content.meta.assemblyStamp}</p>
          <p className="d2-scope">{content.meta.scopeLineToday}</p>
        </div>
        <div className="d2-weather">
          <p className="d2-weather-line">{t.weather.line}</p>
          <button type="button" className="d2-textbtn" aria-expanded={open.has('wx')} onClick={() => toggle('wx')}>
            {open.has('wx') ? 'Hide basis' : 'See the basis'}
          </button>
          {open.has('wx') ? <p className="d2-small d2-muted-text">{t.weather.basis}</p> : null}
        </div>
        <div className="d2-askbox d2-askbox-rail">
          <label className="d2-fieldlabel" htmlFor="d2-today-ask">Ask Dunwoody</label>
          <div className="d2-askrow">
            <input id="d2-today-ask" className="d2-input" value={askText} onChange={(e) => setAskText(e.target.value)}
              placeholder="Ask about a rule, a place, a deadline" onKeyDown={(e) => { if (e.key === 'Enter') submitAsk(); }} />
            <button type="button" className="d2-btn d2-btn-primary" onClick={submitAsk}>Ask</button>
          </div>
          <div className="d2-chiprow">
            {content.ask.map((a) => (
              <button key={a.id} type="button" className="d2-chip" onClick={() => openAnswer(a.id)}>{shortQuestion(a.question)}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="d2-today-main">
        <section className="d2-group" aria-label="Disruptions and status">
          {t.disruptionGroup.map((d, i) => (
            <div key={i} className={`d2-disruption${d.kind === 'couldnt-check' ? ' d2-disruption-unchecked' : ''}`}>
              <StatusWord word={d.kind === 'couldnt-check' ? 'Could not check' : 'Confirmed'} />
              <p className="d2-body">{d.text}</p>
              {d.kind === 'couldnt-check' && 'action' in d && d.action ? <p className="d2-small">{d.action}</p> : null}
            </div>
          ))}
        </section>

        {(followedPlaces.length > 0 || followedDeadlines.length > 0) ? (
          <section className="d2-group d2-resurfaced" aria-label="Resurfaced for you">
            <h2 className="d2-group-title">Resurfaced, because you followed it</h2>
            {followedDeadlines.map((d) => (
              <p key={d.id} className="d2-resurface-line"><span className="d2-mono">{d.daysLeft} days left</span> {d.title}, {d.institution}. Due {d.dateLabel}.</p>
            ))}
            {followedPlaces.map((p) => (
              <p key={p.id} className="d2-resurface-line">{p.livedName}: {p.statusLine}</p>
            ))}
            <button type="button" className="d2-textbtn" onClick={() => goSurface('friday')}>See them in the Friday edition</button>
          </section>
        ) : null}

        <section className="d2-group" aria-label="Today shortlist">
          <h2 className="d2-group-title">Today, in time order</h2>
          {allCleared ? (
            <div className="d2-emptied">
              <p className="d2-emptied-title">Nothing left for today.</p>
              <p className="d2-body">{t.notYetLine.text} {t.notYetLine.opensLabel}</p>
              <p className="d2-small">The day is finished. Tomorrow is composed below.</p>
            </div>
          ) : (
            <div className="d2-list">
              {allDay.map((e) => (
                <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} onClear={() => clear(e.id)} />
              ))}
              {morning.map((e) => (
                <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} onClear={() => clear(e.id)} quiet={e === past} />
              ))}
              <div className="d2-nowline" role="separator" aria-label="Now, 2:20 PM">
                <span className="d2-nowline-pill">Now, 2:20 PM</span>
              </div>
              {evening.map((e) => (
                <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} onClear={() => clear(e.id)} />
              ))}
              <div className="d2-timerow d2-notyet">
                <span className="d2-timerow-time">Not yet</span>
                <span className="d2-timerow-body">
                  <span className="d2-timerow-name">{t.notYetLine.text}</span>
                  <span className="d2-timerow-place">{t.notYetLine.opensLabel}</span>
                </span>
              </div>
            </div>
          )}
          {cleared.size > 0 && !allCleared ? (
            <p className="d2-cleared-line">Cleared today: {cleared.size} {cleared.size === 1 ? 'item' : 'items'} moved below the day. The could not check line above stays until a check succeeds.</p>
          ) : null}
        </section>

        <section className="d2-deadline-line" aria-label="Deadline warning">
          <div>
            <p className="d2-body d2-strong">{t.deadlineWarningLine.text}</p>
            <p className="d2-small">{checkedLine(t.deadlineWarningLine.checkedDate)}</p>
          </div>
          <div className="d2-inline-actions">
            <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" aria-pressed={followed.has(dlKey)} onClick={() => toggleFollow(dlKey)}>
              {followed.has(dlKey) ? 'Following' : 'Follow'}
            </button>
            <button type="button" className="d2-btn d2-btn-primary d2-btn-small" onClick={() => goSurface('deadlines')}>Register</button>
          </div>
        </section>

        <section className="d2-group" aria-label="Full day list">
          <h2 className="d2-group-title">The full day</h2>
          <div className="d2-list">
            {t.fullDayList.map((e) => (
              <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} />
            ))}
          </div>
        </section>

        <section className="d2-group" aria-label="Tomorrow preview">
          <h2 className="d2-group-title">Tomorrow, December 1</h2>
          <div className="d2-list">
            {t.tomorrowPreview.map((e) => (
              <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} />
            ))}
          </div>
          <p className="d2-closing">That is the whole day, composed. Nothing else is scheduled in the sources checked for November 30.</p>
        </section>
      </div>
    </div>
  );
}

function shortQuestion(q: string): string {
  if (q.includes('tree')) return 'Tree removal';
  if (q.includes('fence')) return 'Fence height';
  return 'Daycare waitlist';
}

/* ---------------- Map + place sheet ---------------- */

/* The shared schematic hints place Spruill Gallery ~2% below City Hall, so at
   phone size their pin dots overlap and the labels crowd. A render-side nudge
   for this one pin (the shared content itself is not edited). */
const PIN_NUDGE_Y: Record<string, number> = { 'spruill-gallery': 3.5 };

function pinShape(p: PlaceItem): string {
  if (p.id === 'dha-farmers-market-site') return 'd2-pin-sub';
  if (p.isRing) return 'd2-pin-ring';
  if (p.placeClass === 'District anchor') return 'd2-pin-anchor';
  return 'd2-pin-place';
}

function PlaceSheet({
  place, onClose, goSurface, followed, toggleFollow,
}: {
  place: PlaceItem;
  onClose: () => void;
  goSurface: (s: string) => void;
  followed: Set<string>;
  toggleFollow: (k: string) => void;
}) {
  const { open, toggle } = useExpand();
  const key = `place:${place.id}`;
  const isCall = place.statusKind === 'honest-unknown' && place.phone;
  return (
    <aside className="d2-sheet" role="dialog" aria-label={place.livedName}>
      <div className="d2-sheet-scroll">
        <div className="d2-sheet-head">
          <div>
            <h2 className="d2-display-l">{place.livedName}</h2>
            {place.scopeLine ? <p className="d2-scope-line">{place.scopeLine}</p> : null}
            <p className="d2-small d2-muted-text">{place.officialName} · {place.address}</p>
          </div>
          <button type="button" className="d2-closebtn" onClick={onClose} aria-label={`Close ${place.livedName}`}>Close</button>
        </div>

        <div className="d2-sheet-status">
          <StatusWord word={place.statusKind === 'honest-unknown' ? 'Not confirmed today' : place.placeClass} />
          <p className="d2-body d2-strong">{place.statusLine}</p>
          {place.phone ? <p className="d2-body">Phone: {place.phone}</p> : null}
          {place.id === 'dunwoody-nature-center' ? (
            <p className="d2-small">Programs for today could not be checked in the sources read. Grounds are open sunrise to sunset, and the number is {place.phone}.</p>
          ) : null}
        </div>

        {place.interiorCollapsed ? (
          <p className="d2-collapsed-line">The interior is not shown because its check is overdue.</p>
        ) : place.mentalModelDetails.length > 0 ? (
          <div className="d2-sheet-details">
            {place.mentalModelDetails.map((d, i) => (
              <div key={i} className="d2-mental">
                <p className="d2-body">{d.text}</p>
                <p className="d2-small d2-muted-text">Basis: {d.basis} Status: {d.verificationStatus}.</p>
              </div>
            ))}
          </div>
        ) : null}

        {!place.interiorCollapsed && place.interiorZones.length > 0 ? (
          <div className="d2-zones">
            <h3 className="d2-mini-title">Inside</h3>
            {place.interiorZones.map((z) => (
              <p key={z.label} className="d2-zone-line"><span className="d2-strong">{z.label}.</span> {z.detail}</p>
            ))}
          </div>
        ) : null}

        {place.standingTable ? (
          <div className="d2-standing">
            <h3 className="d2-mini-title">Standing facts</h3>
            <dl className="d2-standing-list">
              {place.standingTable.map((r) => (
                <div key={r.label} className="d2-standing-row"><dt>{r.label}</dt><dd>{r.value}</dd></div>
              ))}
            </dl>
            {place.standingTableNote ? <p className="d2-small d2-muted-text">{place.standingTableNote}</p> : null}
          </div>
        ) : null}

        {place.gapField ? (
          <div className="d2-gapfield">
            <h3 className="d2-mini-title">{place.gapField.label}</h3>
            <p className="d2-body">{place.gapField.gapText}</p>
            <p className="d2-small">{place.gapField.contactText}</p>
          </div>
        ) : null}

        <p className="d2-checked d2-sheet-checked">{place.honesty.checkedDateLine}</p>

        <div className="d2-sheet-links">
          <button type="button" className="d2-linkrow" onClick={() => goSurface('week')}><span>See this place in Week</span><span aria-hidden="true">›</span></button>
          <button type="button" className="d2-linkrow" onClick={() => goSurface('deadlines')}><span>Deadlines connected to this place</span><span aria-hidden="true">›</span></button>
          <button type="button" className="d2-linkrow" onClick={() => goSurface('changes')}><span>Changes Record</span><span aria-hidden="true">›</span></button>
        </div>

        <button type="button" className="d2-textbtn" aria-expanded={open.has('proof')} onClick={() => toggle('proof')}>
          {open.has('proof') ? 'Hide proof' : 'See the proof'}
        </button>
        {open.has('proof') ? (
          <p className="d2-small d2-muted-text">
            {place.honesty.checkedDateLine}. Cadence: {place.honesty.cadenceClass}. Status: {place.honesty.verificationStatus}.
            {place.coordinateBasis ? ` ${place.coordinateBasis}` : ''}
          </p>
        ) : null}
      </div>
      <div className="d2-sheet-actionbar">
        <button type="button" className="d2-btn d2-btn-secondary" aria-pressed={followed.has(key)} onClick={() => toggleFollow(key)}>
          {followed.has(key) ? 'Following' : 'Follow place'}
        </button>
        <button type="button" className="d2-btn d2-btn-primary">
          {isCall ? `Call ${place.phone}` : 'Directions'}
        </button>
      </div>
    </aside>
  );
}

function MapSurface({
  placeId, setPlaceId, goSurface, followed, toggleFollow,
}: {
  placeId: string | null;
  setPlaceId: (id: string | null) => void;
  goSurface: (s: string) => void;
  followed: Set<string>;
  toggleFollow: (k: string) => void;
}) {
  const [listMode, setListMode] = useState(false);
  const [query, setQuery] = useState('');
  const [layers, setLayers] = useState<Set<string>>(new Set(['Places', 'Interiors', 'Changes', 'Construction']));
  const toggleLayer = (l: string) => setLayers((p) => { const n = new Set(p); if (n.has(l)) n.delete(l); else n.add(l); return n; });
  const places = content.mapPlaces.filter((p) => p.livedName.toLowerCase().includes(query.toLowerCase()));
  const selected = content.mapPlaces.find((p) => p.id === placeId) ?? null;

  return (
    <div className="d2-surface d2-map-surface">
      <header className="d2-surface-head">
        <h1 className="d2-heading-m">Map</h1>
        <p className="d2-small">Mill Glen to Brook Run, 9 places, {checkedLine('2026-11-28')}</p>
      </header>
      <div className="d2-chiprow" role="group" aria-label="Map layers">
        {['Places', 'Interiors', 'Changes', 'Construction'].map((l) => (
          <button key={l} type="button" className={`d2-chip${layers.has(l) ? ' d2-chip-applied' : ''}`} aria-pressed={layers.has(l)} onClick={() => toggleLayer(l)}>
            {l}{layers.has(l) ? ' ×' : ''}
          </button>
        ))}
      </div>
      <div className="d2-map-tools">
        <label className="d2-fieldlabel" htmlFor="d2-map-search">Search places</label>
        <input id="d2-map-search" className="d2-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the 9 places" />
        <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" aria-pressed={listMode} onClick={() => setListMode((v) => !v)}>
          {listMode ? 'Map' : 'List'}
        </button>
      </div>

      {listMode ? (
        <div className="d2-list">
          {places.map((p) => (
            <button key={p.id} type="button" className="d2-placerow" onClick={() => setPlaceId(p.id)}>
              <span className="d2-placerow-body">
                <span className="d2-timerow-name">{p.livedName}</span>
                {p.scopeLine ? <span className="d2-timerow-place">{p.scopeLine}</span> : null}
                <span className="d2-timerow-place">{p.statusLine}</span>
                <span className="d2-checked">{p.honesty.checkedDateLine}</span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
          {places.length === 0 ? <p className="d2-body">No places match that search in this slice. The nearest populated band is Mill Glen to Brook Run.</p> : null}
        </div>
      ) : (
        <div className="d2-map-wrap">
          <div className="d2-map-canvas" role="group" aria-label="Schematic map, Mill Glen to Brook Run">
            <svg className="d2-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 52 C 25 48, 45 55, 70 50 L 100 46" className="d2-road-main" />
              <path d="M30 0 C 34 30, 28 60, 36 100" className="d2-road" />
              <path d="M62 0 C 60 25, 66 45, 60 100" className="d2-road" />
              <path d="M0 78 C 30 74, 60 80, 100 72" className="d2-road" />
              <ellipse cx="78" cy="62" rx="17" ry="13" className="d2-park-shape" />
              <ellipse cx="58" cy="26" rx="13" ry="10" className="d2-park-shape" />
              <ellipse cx="60" cy="14" rx="9" ry="6" className="d2-club-shape" />
            </svg>
            <span className="d2-map-label d2-map-label-a">Mill Glen</span>
            <span className="d2-map-label d2-map-label-b">Brook Run Park, 110 acres</span>
            <span className="d2-map-label d2-map-label-c">Ashford Dunwoody Rd</span>
            {places.filter((p) => p.schematicHint).map((p) => (
              <button key={p.id} type="button"
                className={`d2-pin ${pinShape(p)}${selected?.id === p.id ? ' d2-pin-selected' : ''}`}
                style={{ left: `${p.schematicHint!.x}%`, top: `${p.schematicHint!.y + (PIN_NUDGE_Y[p.id] ?? 0)}%` }}
                onClick={() => setPlaceId(p.id)} aria-label={`${p.livedName}. ${p.statusLine}`}>
                <span className="d2-pin-label">{p.livedName}</span>
              </button>
            ))}
          </div>
          <p className="d2-small d2-map-note">Dunwoody Village has no verified map position in this content set, so it has no pin. Find it in List.</p>
        </div>
      )}

      {selected ? (
        <PlaceSheet place={selected} onClose={() => setPlaceId(null)} goSurface={goSurface} followed={followed} toggleFollow={toggleFollow} />
      ) : null}
    </div>
  );
}

/* ---------------- Week + Friday ---------------- */

function WeekSurface({ goSurface, followed }: { goSurface: (s: string) => void; followed: Set<string> }) {
  const { open, toggle } = useExpand();
  const [household, setHousehold] = useState(true);
  const [clearedDays, setClearedDays] = useState<Set<string>>(new Set());
  const dayRefs = useRef<Record<string, HTMLElement | null>>({});
  const byId = new Map(content.week.events.map((e) => [e.id, e]));
  const jump = (date: string) => dayRefs.current[date]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const heroDl = content.deadlines.items.find((d) => d.id === content.deadlines.heroId)!;
  const followedDl = content.deadlines.items.filter((d) => followed.has(`deadline:${d.id}`));

  return (
    <div className="d2-surface d2-week">
      <div className="d2-week-layout">
        <div className="d2-week-rail">
          <header className="d2-surface-head">
            <h1 className="d2-heading-m">This week, November 30 to December 6</h1>
            <p className="d2-small">{checkedLine(content.week.checkedDate)}</p>
          </header>
          <div className="d2-chiprow">
            <button type="button" className={`d2-chip${household ? ' d2-chip-applied' : ''}`} aria-pressed={household} onClick={() => setHousehold((v) => !v)}>
              Household fit{household ? ' ×' : ''}
            </button>
            <button type="button" className="d2-chip" onClick={() => goSurface('friday')}>Friday edition</button>
          </div>
          <nav className="d2-dayjump" aria-label="Jump to a day">
            {content.week.days.map((d, i) => (
              <button key={d.date} type="button" className={`d2-daypill${i === 0 ? ' d2-daypill-today' : ''}`} onClick={() => jump(d.date)}>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]} {Number(d.date.slice(8))}
                {i === 0 ? <span className="d2-daypill-word">Today</span> : null}
              </button>
            ))}
          </nav>
        </div>

        <div className="d2-week-main">
          {content.week.days.map((day) => {
            const evs = day.eventIds.map((id) => byId.get(id)!).filter(Boolean)
              .filter((e) => !household || e.ageFit !== 'Spruill members');
            const nothing = content.week.dayNothings.find((n) => n.id === day.nothingId);
            const cleared = clearedDays.has(day.date);
            return (
              <section key={day.date} className="d2-daygroup" ref={(el) => { dayRefs.current[day.date] = el; }} aria-label={day.dayLabel}>
                <div className="d2-dayhead">
                  <h2 className="d2-heading-s">{day.dayLabel}</h2>
                  {!cleared ? (
                    <button type="button" className="d2-textbtn" onClick={() => setClearedDays((p) => new Set(p).add(day.date))}>Finish this day</button>
                  ) : null}
                </div>
                {cleared ? (
                  <p className="d2-day-closed">Day finished. Nothing left in this day group.</p>
                ) : (
                  <>
                    <div className="d2-list">
                      {evs.map((e) => (
                        <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} />
                      ))}
                    </div>
                    {household && day.date === '2026-12-04' ? (
                      <p className="d2-small d2-widen-note">A members only listing for this day is hidden by the household fit chip. Remove the chip to widen the week.</p>
                    ) : null}
                    {nothing ? (
                      <div className="d2-nothing">
                        <p className="d2-body">{nothing.text}</p>
                        {nothing.nextOccurrence ? <p className="d2-small">{nothing.nextOccurrence}</p> : null}
                        {nothing.action ? <p className="d2-small">{nothing.action}</p> : null}
                      </div>
                    ) : null}
                  </>
                )}
              </section>
            );
          })}
        </div>

        <aside className="d2-due-rail" aria-label="Due this week">
          <h2 className="d2-mini-title">Due, kept separate from When</h2>
          <p className="d2-body"><span className="d2-strong">Due:</span> School Choice closes {heroDl.dateLabel}. {heroDl.daysLeft} days left.</p>
          <button type="button" className="d2-btn d2-btn-primary d2-btn-small" onClick={() => goSurface('deadlines')}>Open Deadlines</button>
          {followedDl.map((d) => (
            <p key={d.id} className="d2-resurface-line">Following: {d.title}, {d.institution}, due {d.dateLabel}.</p>
          ))}
          <p className="d2-small d2-due-season">Season line: Spruill Holiday Art Fair runs Nov 13 to Dec 23 at Spruill Gallery.</p>
        </aside>
      </div>
    </div>
  );
}

function FridaySurface({ followed }: { followed: Set<string> }) {
  const f = content.fridayEdition;
  const { open, toggle } = useExpand();
  const [showFull, setShowFull] = useState(false);
  const [showOlder, setShowOlder] = useState(false);
  const [finished, setFinished] = useState(false);
  const snowflake = content.week.events.find((e) => e.id === 'w-12-05-snowflake')!;
  const followedDl = content.deadlines.items.filter((d) => followed.has(`deadline:${d.id}`));
  const followedPl = content.mapPlaces.filter((p) => followed.has(`place:${p.id}`));

  return (
    <div className="d2-surface d2-friday">
      <div className="d2-friday-band">
        <h1 className="d2-display-l d2-band-title">{f.headline}</h1>
        <p className="d2-band-sub">{f.assembledAtLabel} {f.excludedForFit[0].reason}</p>
      </div>

      {(followedDl.length > 0 || followedPl.length > 0) ? (
        <section className="d2-group d2-resurfaced" aria-label="Friday review">
          <h2 className="d2-group-title">Friday Review: what you followed this week</h2>
          {followedDl.map((d) => <p key={d.id} className="d2-resurface-line">{d.title}, {d.institution}. Due {d.dateLabel}, {d.daysLeft} days left from Monday.</p>)}
          {followedPl.map((p) => <p key={p.id} className="d2-resurface-line">{p.livedName}: {p.statusLine}</p>)}
        </section>
      ) : null}

      <div className="d2-chiprow">
        <button type="button" className={`d2-chip${showFull ? ' d2-chip-applied' : ''}`} aria-pressed={showFull} onClick={() => setShowFull((v) => !v)}>Show full events</button>
        <button type="button" className={`d2-chip${showOlder ? ' d2-chip-applied' : ''}`} aria-pressed={showOlder} onClick={() => setShowOlder((v) => !v)}>Show older kids</button>
      </div>

      {finished ? (
        <div className="d2-emptied">
          <p className="d2-emptied-title">Weekend planned.</p>
          <p className="d2-body">Nothing left to decide in this edition. The deadline line and the fallback line stay below, because they are due facts, not weekend rows.</p>
          <button type="button" className="d2-textbtn" onClick={() => setFinished(false)}>Reopen the edition</button>
        </div>
      ) : (
        <>
          <div className="d2-weekend-cols">
            <section aria-label="Saturday, Dec 5">
              <h2 className="d2-heading-s">Saturday, Dec 5</h2>
              <div className="d2-list">
                {f.saturday.map((e) => <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} />)}
                {showFull ? <TimeRow ev={snowflake} expanded={open.has(snowflake.id)} onToggle={() => toggle(snowflake.id)} /> : null}
              </div>
            </section>
            <section aria-label="Sunday, Dec 6">
              <h2 className="d2-heading-s">Sunday, Dec 6</h2>
              <div className="d2-list">
                {f.sunday.map((e) => <TimeRow key={e.id} ev={e} expanded={open.has(e.id)} onToggle={() => toggle(e.id)} />)}
              </div>
            </section>
          </div>
          {showOlder ? <p className="d2-body d2-widen-note">No additional sourced weekend events for older kids appear in the sources checked for this week. The groups above are the whole widened set.</p> : null}
          <p className="d2-small">Left out of this edition: {f.excludedForFit[0].name}. {f.excludedForFit[0].reason}</p>
          <button type="button" className="d2-btn d2-btn-primary" onClick={() => setFinished(true)}>Finish the weekend</button>
        </>
      )}

      <section className="d2-deadline-line" aria-label="Deadline line">
        <p className="d2-body d2-strong">{f.prepLine.text}</p>
        <p className="d2-small">{checkedLine(f.prepLine.checkedDate)}</p>
      </section>
      <section className="d2-group" aria-label="Weather fallback">
        <p className="d2-body">{f.weatherFallbackLine.text}</p>
        <button type="button" className="d2-textbtn" aria-expanded={open.has('fb')} onClick={() => toggle('fb')}>{open.has('fb') ? 'Hide basis' : 'See the basis'}</button>
        {open.has('fb') ? <p className="d2-small d2-muted-text">{f.weatherFallbackLine.basis}</p> : null}
      </section>
    </div>
  );
}

/* ---------------- Deadlines ---------------- */

function DeadlineRow({
  d, expanded, onToggle, onAct, followed, toggleFollow,
}: {
  d: DeadlineItem;
  expanded: boolean;
  onToggle: () => void;
  onAct: () => void;
  followed: Set<string>;
  toggleFollow: (k: string) => void;
}) {
  const key = `deadline:${d.id}`;
  const isFull = d.status === 'Full';
  return (
    <div className="d2-dlrow">
      <button type="button" className="d2-dlrow-main" aria-expanded={expanded} onClick={onToggle}>
        <span className="d2-dl-days"><span className="d2-mono d2-dl-num">{d.daysLeft}</span><span className="d2-dl-dayslabel">days left</span></span>
        <span className="d2-timerow-body">
          <span className="d2-timerow-name">{d.title}</span>
          <span className="d2-timerow-place">{d.institution} · {d.whoFor}</span>
          <span className="d2-timerow-meta">
            <StatusWord word={d.status} />
            <span className="d2-checked">Register by {d.dateLabel}</span>
          </span>
          {d.fillsEarlyFlag === 'pattern' ? <span className="d2-small">Fills early pattern, labeled as pattern.</span> : null}
        </span>
        <span className="d2-expand-label">{expanded ? 'Close' : 'Details'}</span>
      </button>
      {expanded ? (
        <div className="d2-timerow-detail">
          {d.note ? <p className="d2-detail-text">{d.note}</p> : null}
          <p className="d2-detail-text">Act this week, while the window is open. The due date on the right of this row is the hard date, and it never merges with the when.</p>
          {d.firstVerifiedDate ? <p className="d2-detail-text d2-detail-muted">First verified {fullDate(d.firstVerifiedDate)}. {checkedLine(d.checkedDate)}. Status: {d.verificationStatus}.</p> : null}
          {d.nextWindowOrContact ? <p className="d2-detail-text">{d.nextWindowOrContact}</p> : null}
          <div className="d2-inline-actions">
            <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" aria-pressed={followed.has(key)} onClick={() => toggleFollow(key)}>
              {followed.has(key) ? 'Following' : 'Follow'}
            </button>
            {isFull ? (
              <span className="d2-body d2-strong">{d.action}</span>
            ) : (
              <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" onClick={onAct}>Mark acted on</button>
            )}
          </div>
          {!isFull ? <p className="d2-small">{d.action}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function DeadlinesSurface({ followed, toggleFollow }: { followed: Set<string>; toggleFollow: (k: string) => void }) {
  const { open, toggle } = useExpand();
  const [acted, setActed] = useState<Set<string>>(new Set());
  const [household, setHousehold] = useState(true);
  const hero = content.deadlines.items.find((d) => d.id === content.deadlines.heroId)!;
  const rest = content.deadlines.items.filter((d) => d.id !== hero.id);
  const urgent = rest.filter((d) => d.daysLeft <= 14 && !acted.has(d.id));
  const later = rest.filter((d) => d.daysLeft > 14 && !acted.has(d.id));
  const heroActed = acted.has(hero.id);
  const heroKey = `deadline:${hero.id}`;
  const act = (id: string) => setActed((p) => new Set(p).add(id));

  return (
    <div className="d2-surface">
      <header className="d2-surface-head">
        <h1 className="d2-heading-m">Deadlines for your household, next 45 days and beyond</h1>
        <p className="d2-small">{content.deadlines.scopeLine}</p>
      </header>
      <div className="d2-chiprow">
        <button type="button" className={`d2-chip${household ? ' d2-chip-applied' : ''}`} aria-pressed={household} onClick={() => setHousehold((v) => !v)}>Household match{household ? ' ×' : ''}</button>
      </div>

      <div className="d2-dl-layout">
        <div>
          {!heroActed ? (
            <section className="d2-hero" aria-label="Nearest deadline">
              <div className="d2-hero-num">
                <span className="d2-mono d2-hero-numeral">{hero.daysLeft}</span>
                <span className="d2-hero-words">days left</span>
              </div>
              <div className="d2-hero-body">
                <h2 className="d2-heading-s">{hero.title}</h2>
                <p className="d2-body">{hero.institution}. {hero.whoFor}.</p>
                <p className="d2-body">Register by {hero.dateLabel}. Act this week.</p>
                <StatusWord word={hero.status} date={checkedLine(hero.checkedDate)} />
                <div className="d2-inline-actions">
                  <button type="button" className="d2-btn d2-btn-primary" onClick={() => act(hero.id)}>Register</button>
                  <button type="button" className="d2-btn d2-btn-secondary" aria-pressed={followed.has(heroKey)} onClick={() => toggleFollow(heroKey)}>
                    {followed.has(heroKey) ? 'Following' : 'Follow'}
                  </button>
                </div>
                <p className="d2-small">{hero.action}. {hero.nextWindowOrContact}</p>
              </div>
            </section>
          ) : (
            <p className="d2-day-closed">The hero deadline was acted on and moved to the Closed group below. Every other deadline stays on this page.</p>
          )}

          <section aria-label="Urgent, 14 days or fewer">
            <h2 className="d2-group-title">Urgent, 14 days or fewer</h2>
            {urgent.length === 0 ? (
              <p className="d2-body">Nothing else due in the next 14 days. Next cliff: camp and school dates in January and February, in the list beside this group.</p>
            ) : (
              <div className="d2-list">
                {urgent.map((d) => (
                  <DeadlineRow key={d.id} d={d} expanded={open.has(d.id)} onToggle={() => toggle(d.id)} onAct={() => act(d.id)} followed={followed} toggleFollow={toggleFollow} />
                ))}
              </div>
            )}
          </section>
        </div>

        <div>
          <section aria-label="Later deadlines">
            <h2 className="d2-group-title">Season cliff: January and February</h2>
            <p className="d2-small d2-cliff-line">The February camps and spring swim class season is framed by these school cliffs: Marist on Jan 22, OLA on Jan 31, St. Jude on Feb 8, Epstein on Feb 14, and St. Pius X aid on Mar 1.</p>
            <div className="d2-list d2-list-loose">
              {later.map((d) => (
                <DeadlineRow key={d.id} d={d} expanded={open.has(d.id)} onToggle={() => toggle(d.id)} onAct={() => act(d.id)} followed={followed} toggleFollow={toggleFollow} />
              ))}
            </div>
          </section>
          {acted.size > 0 ? (
            <section aria-label="Closed group">
              <h2 className="d2-group-title">Closed group</h2>
              {content.deadlines.items.filter((d) => acted.has(d.id)).map((d) => (
                <p key={d.id} className="d2-resurface-line"><StatusWord word="Closed" /> {d.title}, {d.institution}. Acted on from this page.</p>
              ))}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Changes Record ---------------- */

function ChangeEntryBlock({ c, goMapPlace }: { c: ChangeEntry; goMapPlace: (id: string) => void }) {
  const { open, toggle } = useExpand();
  return (
    <article className="d2-change">
      <div className="d2-change-main">
        <StatusWord word={c.state} />
        <h3 className="d2-change-name">{c.name}</h3>
        <p className="d2-small">{c.area}</p>
        <p className="d2-body">{c.eventDateLabel}</p>
        {c.firstSeenLabel ? <p className="d2-small">{c.firstSeenLabel}</p> : null}
        {c.latenessLine ? <p className="d2-body">{c.latenessLine}</p> : null}
        <button type="button" className="d2-textbtn" aria-expanded={open.has('b')} onClick={() => toggle('b')}>{open.has('b') ? 'Hide basis' : 'See the basis'}</button>
        {open.has('b') ? (
          <div>
            <p className="d2-small">{c.basisLine}</p>
            <p className="d2-small d2-muted-text">Verified {fullDate(c.verifiedDate)}. {checkedLine(c.checkedDate)}. Status: {c.verificationStatus}.</p>
            {c.id === 'change-stable-opened-late' ? (
              <button type="button" className="d2-textbtn" onClick={() => goMapPlace('dunwoody-village')}>See Dunwoody Village on the Map</button>
            ) : null}
          </div>
        ) : null}
      </div>
      {c.correctionNote ? (
        <div className="d2-correction">
          <StatusWord word="Corrected" date={fullDate(c.correctionNote.date)} />
          <p className="d2-body">{c.correctionNote.text}</p>
        </div>
      ) : null}
    </article>
  );
}

function ChangesSurface({ goMapPlace }: { goMapPlace: (id: string) => void }) {
  const [showComing, setShowComing] = useState(false);
  const [showClosed, setShowClosed] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [tipSent, setTipSent] = useState(false);
  const main = content.changes.filter((c) => c.state === 'Opened' || c.state === 'Corrected');
  const coming = content.changes.filter((c) => c.state === 'Coming');
  const closed = content.changes.filter((c) => c.state === 'Closed');

  return (
    <div className="d2-surface d2-changes">
      <header className="d2-surface-head d2-changes-head">
        <div>
          <h1 className="d2-heading-m">Changes Log</h1>
          <p className="d2-small">Checked weekly. Last checked November 28, 2026. Coverage is the monitored Dunwoody sources in the record, stated in full one tap away in any entry basis.</p>
        </div>
        <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" onClick={() => setTipOpen((v) => !v)}>Tip us</button>
      </header>
      {tipOpen ? (
        <div className="d2-tipbox">
          {tipSent ? (
            <p className="d2-body">Tip received as unverified. It enters the tip queue, never the log, until it can be evidenced.</p>
          ) : (
            <>
              <label className="d2-fieldlabel" htmlFor="d2-tip">What changed, and where</label>
              <input id="d2-tip" className="d2-input" placeholder="Name and place" />
              <button type="button" className="d2-btn d2-btn-primary d2-btn-small" onClick={() => setTipSent(true)}>Send tip</button>
            </>
          )}
        </div>
      ) : null}
      <div className="d2-change-list">
        {main.map((c) => <ChangeEntryBlock key={c.id} c={c} goMapPlace={goMapPlace} />)}
      </div>
      <button type="button" className="d2-groupheader" aria-expanded={showComing} onClick={() => setShowComing((v) => !v)}>
        Coming, {coming.length} {coming.length === 1 ? 'entry' : 'entries'}. Nearest: {coming[0]?.name}, {coming[0]?.eventDateLabel}.
        <span aria-hidden="true">{showComing ? '−' : '+'}</span>
      </button>
      {showComing ? <div className="d2-change-list">{coming.map((c) => <ChangeEntryBlock key={c.id} c={c} goMapPlace={goMapPlace} />)}</div> : null}
      <button type="button" className="d2-groupheader" aria-expanded={showClosed} onClick={() => setShowClosed((v) => !v)}>
        Closed, {closed.length} {closed.length === 1 ? 'entry' : 'entries'}.
        <span aria-hidden="true">{showClosed ? '−' : '+'}</span>
      </button>
      {showClosed ? <div className="d2-change-list">{closed.map((c) => <ChangeEntryBlock key={c.id} c={c} goMapPlace={goMapPlace} />)}</div> : null}
    </div>
  );
}

/* ---------------- Guides ---------------- */

function GuidesIndex({ goSurface }: { goSurface: (s: string) => void }) {
  const { open, toggle } = useExpand();
  const g = content.guides.featuredGuide;
  const jw = content.faithDirectory[0];
  return (
    <div className="d2-surface">
      <header className="d2-surface-head">
        <h1 className="d2-heading-m">Guides</h1>
        <p className="d2-small">Walk through a whole job in one line.</p>
      </header>
      <section className="d2-featured-guide" aria-label="Featured guide">
        <h2 className="d2-heading-s">{g.title}</h2>
        <p className="d2-body">{g.outcomeLine}</p>
        <p className="d2-small">{g.whoFor} · {g.checkedDateLine} · 6 steps</p>
        <button type="button" className="d2-btn d2-btn-primary" onClick={() => goSurface('guide')}>Open the guide</button>
      </section>
      {content.guides.indexGroups.map((grp) => (
        <section key={grp.group} aria-label={grp.group}>
          <h2 className="d2-group-title">{grp.group}</h2>
          <div className="d2-list">
            {grp.guides.map((item) => (
              <div key={item.id} className="d2-guiderow">
                <button type="button" className="d2-guiderow-main" aria-expanded={open.has(item.id)} onClick={() => toggle(item.id)}>
                  <span className="d2-timerow-body">
                    <span className="d2-timerow-name">{item.title}</span>
                    <span className="d2-timerow-place">{item.whoFor}</span>
                    <span className="d2-checked">{checkedLine(item.checkedDate)}{item.stepCount ? ` · ${item.stepCount} steps` : ''}</span>
                  </span>
                  <span className="d2-expand-label">{open.has(item.id) ? 'Close' : 'Details'}</span>
                </button>
                {open.has(item.id) ? (
                  <div className="d2-timerow-detail">
                    <p className="d2-detail-text">{item.depth}</p>
                    {item.id === 'guide-new-resident-index' ? (
                      <button type="button" className="d2-btn d2-btn-primary d2-btn-small" onClick={() => goSurface('guide')}>Open the guide</button>
                    ) : null}
                    {item.id === 'guide-faith-worship' && jw ? (
                      <div className="d2-detail-text">
                        <p className="d2-strong">{jw.congregation} ({jw.tradition}, {jw.language})</p>
                        <p>{jw.address}</p>
                        {jw.meetings.map((m) => <p key={m.label}>{m.label}: {m.value}</p>)}
                        <p className="d2-detail-muted">{checkedLine(jw.checkedDate)}. Source: {jw.sourceName}.</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="d2-small">{content.guides.v1SetNote}</p>
    </div>
  );
}

function GuidePage({ goSurface, goMapPlace }: { goSurface: (s: string) => void; goMapPlace: (id: string) => void }) {
  const g = content.guides.featuredGuide;
  const [done, setDone] = useState<Set<number>>(new Set());
  const markDone = (order: number) => setDone((p) => new Set(p).add(order));
  const active = g.steps.filter((s) => !done.has(s.order));
  const next = active[0];
  const allDone = active.length === 0;
  const stepRefs = useRef<Record<number, HTMLElement | null>>({});

  return (
    <div className="d2-surface d2-guide">
      <div className="d2-guide-layout">
        <aside className="d2-guide-rail">
          <p className="d2-small">{g.checkedDateLine} · Recheck cadence: Core</p>
          <h2 className="d2-mini-title">Steps, in job order</h2>
          <ol className="d2-stepindex">
            {g.steps.map((s) => (
              <li key={s.order}>
                <button type="button" className="d2-stepindex-row" onClick={() => stepRefs.current[s.order]?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  <span>{s.title}</span>
                  {done.has(s.order) ? <span className="d2-stepindex-state">Done</span> : next?.order === s.order ? <span className="d2-stepindex-state">Next step</span> : null}
                </button>
              </li>
            ))}
          </ol>
        </aside>
        <div className="d2-guide-main">
          <header className="d2-surface-head">
            <h1 className="d2-display-l">{g.title}</h1>
            <p className="d2-small">For new residents · {g.checkedDateLine}</p>
            <p className="d2-body d2-guide-outcome">{g.outcomeLine}</p>
          </header>

          {allDone ? (
            <div className="d2-guide-done-band">
              <p className="d2-display-l d2-band-title">You are set up.</p>
              <p className="d2-band-sub">Every step is in the Done section below. Today is now the daily habit.</p>
              <button type="button" className="d2-btn d2-btn-band" onClick={() => goSurface('today')}>Go to Today</button>
            </div>
          ) : next ? (
            <section className="d2-nextstep" ref={(el) => { stepRefs.current[next.order] = el; }} aria-label="Next step">
              <p className="d2-eyebrow">Next step, {next.order} of {g.steps.length}</p>
              <h2 className="d2-heading-s">{next.title}</h2>
              <p className="d2-body-long">{next.answer}</p>
              <p className="d2-body d2-strong">{next.action}</p>
              <p className="d2-small">{checkedLine(next.checkedDate)} · Status: {next.verificationStatus}</p>
              <button type="button" className="d2-btn d2-btn-primary" onClick={() => markDone(next.order)}>Mark done</button>
            </section>
          ) : null}

          <section aria-label="All steps">
            {active.filter((s) => s.order !== next?.order).map((s) => (
              <article key={s.order} className="d2-step" ref={(el) => { stepRefs.current[s.order] = el; }}>
                <p className="d2-eyebrow">Step {s.order}</p>
                <h3 className="d2-step-title">{s.title}</h3>
                <p className="d2-body-long">{s.answer}</p>
                <p className="d2-body d2-strong">{s.action}</p>
                <p className="d2-small">{checkedLine(s.checkedDate)} · Status: {s.verificationStatus}</p>
                {s.order === 5 ? (
                  <button type="button" className="d2-textbtn" onClick={() => goSurface('deadlines')}>Open Deadlines, the owning surface</button>
                ) : null}
                {s.order === 6 ? (
                  <div className="d2-inline-actions">
                    <button type="button" className="d2-textbtn" onClick={() => goMapPlace('brook-run-park')}>Brook Run Park on the Map</button>
                    <button type="button" className="d2-textbtn" onClick={() => goMapPlace('dunwoody-nature-center')}>Nature Center on the Map</button>
                  </div>
                ) : null}
                <button type="button" className="d2-btn d2-btn-secondary d2-btn-small" onClick={() => markDone(s.order)}>Mark done</button>
              </article>
            ))}
          </section>

          {done.size > 0 ? (
            <section className="d2-done-section" aria-label="Done">
              <h2 className="d2-group-title">Done</h2>
              {g.steps.filter((s) => done.has(s.order)).map((s) => (
                <p key={s.order} className="d2-done-line">{s.title}</p>
              ))}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Ask ---------------- */

function AskView({ openAnswer, goSurface }: { openAnswer: (id: string) => void; goSurface: (s: string) => void }) {
  const [text, setText] = useState('');
  const [noMatch, setNoMatch] = useState(false);
  const submit = (q: string) => {
    const s = q.toLowerCase();
    if (s.includes('tree')) openAnswer('ask-tree-removal');
    else if (s.includes('fence')) openAnswer('ask-fence-partial');
    else if (s.includes('daycare') || s.includes('waitlist') || s.includes('preschool')) openAnswer('ask-daycare-waitlist');
    else if (s.includes('deadline') || s.includes('school choice')) goSurface('deadlines');
    else setNoMatch(true);
  };
  return (
    <div className="d2-surface d2-ask">
      <h1 className="d2-heading-s">Ask Dunwoody</h1>
      <label className="d2-fieldlabel" htmlFor="d2-ask-field">Your question</label>
      <div className="d2-askrow">
        <input id="d2-ask-field" className="d2-input d2-input-large" value={text} onChange={(e) => { setText(e.target.value); setNoMatch(false); }}
          placeholder="Ask about a rule, a place, a deadline" onKeyDown={(e) => { if (e.key === 'Enter') submit(text); }} />
        <button type="button" className="d2-btn d2-btn-primary" onClick={() => submit(text)}>Ask</button>
      </div>
      <div className="d2-chiprow">
        {content.ask.map((a) => (
          <button key={a.id} type="button" className="d2-chip" onClick={() => openAnswer(a.id)}>{shortQuestion(a.question)}</button>
        ))}
        <button type="button" className="d2-chip" onClick={() => goSurface('deadlines')}>School Choice deadline</button>
      </div>
      {noMatch ? <p className="d2-body">No sourced answer in this content set matches that question yet. The top questions above are the sourced set for this edition.</p> : null}
      <p className="d2-body">Answers from Dunwoody verified sources only. Every answer shows its source.</p>
      <section aria-label="Recent questions">
        <h2 className="d2-group-title">Top questions</h2>
        <div className="d2-list">
          {content.ask.map((a) => (
            <button key={a.id} type="button" className="d2-placerow" onClick={() => openAnswer(a.id)}>
              <span className="d2-timerow-name">{a.question}</span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      </section>
      <p className="d2-body d2-promise">If we cannot source it, we will say so and tell you who can help.</p>
    </div>
  );
}

function AnswerView({
  answer, goSurface, back,
}: {
  answer: AskAnswer;
  goSurface: (s: string) => void;
  back: () => void;
}) {
  const { open, toggle } = useExpand();
  const [thumb, setThumb] = useState<'up' | 'down' | null>(null);
  return (
    <div className="d2-surface d2-answer">
      <button type="button" className="d2-textbtn" onClick={back}>Back to Ask</button>
      <p className="d2-small">{answer.question}</p>
      {answer.answerType === 'partial' ? <p className="d2-answer-flag">Partial answer</p> : null}
      {answer.answerType === 'no-public-source' ? <p className="d2-answer-flag">No public source</p> : null}
      <p className="d2-body-long d2-answer-body">{answer.plainAnswer}</p>
      {answer.verificationLabel ? <p className="d2-body"><StatusWord word={answer.verificationLabel} /></p> : null}
      {answer.whatThisMeans ? <p className="d2-body-long">{answer.whatThisMeans}</p> : null}
      {answer.gapStatement ? <p className="d2-body-long">{answer.gapStatement}</p> : null}

      {answer.receipt ? (
        <div className="d2-receipt-wrap">
          <button type="button" className="d2-textbtn" aria-expanded={open.has('r')} onClick={() => toggle('r')}>
            {open.has('r') ? 'Hide the source' : 'See the source'}
          </button>
          {open.has('r') ? (
            <div className="d2-receipt">
              <p className="d2-body"><span className="d2-strong">Source:</span> {answer.receipt.sourceName}</p>
              <p className="d2-body"><span className="d2-strong">Owner:</span> {answer.receipt.owner}</p>
              <p className="d2-body"><span className="d2-strong">Section:</span> {answer.receipt.exactSection}</p>
              <p className="d2-body"><span className="d2-strong">Summary, not a quote:</span> {answer.receipt.passageSummary}</p>
              {answer.receipt.officialLink ? (
                <p className="d2-body"><a className="d2-link" href={answer.receipt.officialLink} target="_blank" rel="noreferrer">Official source page</a></p>
              ) : null}
            </div>
          ) : null}
          <p className="d2-checked">{checkedLine(answer.receipt.checkedDate)}</p>
        </div>
      ) : null}

      {answer.directContact ? (
        <div className="d2-nextaction">
          <p className="d2-body d2-strong">{answer.directContact}</p>
        </div>
      ) : null}
      {answer.nearestSourceableFact ? (
        <div className="d2-nextaction">
          <p className="d2-body">{answer.nearestSourceableFact}</p>
          <button type="button" className="d2-btn d2-btn-primary d2-btn-small" onClick={() => goSurface('deadlines')}>Open Deadlines</button>
        </div>
      ) : null}
      {!answer.directContact && !answer.nearestSourceableFact && answer.receipt ? (
        <p className="d2-small">Next step: check the buffer or the permit rule above before work starts, using the official source page in the receipt.</p>
      ) : null}

      <div className="d2-thumbs">
        <span className="d2-small">Was this answer useful?</span>
        <button type="button" className="d2-textbtn" aria-pressed={thumb === 'up'} onClick={() => setThumb('up')}>Yes</button>
        <button type="button" className="d2-textbtn" aria-pressed={thumb === 'down'} onClick={() => setThumb('down')}>No</button>
        {thumb ? <span className="d2-small">Recorded. Thank you.</span> : null}
      </div>
    </div>
  );
}

/* ---------------- Root ---------------- */

export default function Direction2() {
  const [surface, setSurface] = useState<string>(() => initialSurface(SURFACES, 'today'));
  const [placeId, setPlaceId] = useState<string | null>(() => initialParam('place'));
  /* Sheets close with Esc (gate protocol A1). */
  useEffect(() => {
    if (!placeId) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setPlaceId(null); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [placeId]);
  const [askId, setAskId] = useState<string>(() => initialParam('ask') ?? 'ask-tree-removal');
  const [followed, setFollowed] = useState<Set<string>>(new Set());

  useEffect(() => {
    const s = initialSurface(SURFACES, 'today');
    if (s === 'map' && initialParam('place')) setPlaceId(initialParam('place'));
    if (s === 'answer' && initialParam('ask')) setAskId(initialParam('ask')!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goSurface = (s: string) => { setSurface(s); window.scrollTo({ top: 0 }); };
  const toggleFollow = (k: string) =>
    setFollowed((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const openAnswer = (id: string) => { setAskId(id); goSurface('answer'); };
  const goMapPlace = (id: string) => { setPlaceId(id); goSurface('map'); };
  const answer = content.ask.find((a) => a.id === askId) ?? content.ask[0];

  const navItems: { key: string; label: string; surfaces: string[] }[] = [
    { key: 'today', label: 'Today', surfaces: ['today'] },
    { key: 'map', label: 'Map', surfaces: ['map'] },
    { key: 'week', label: 'Week', surfaces: ['week', 'friday'] },
    { key: 'deadlines', label: 'Deadlines', surfaces: ['deadlines'] },
    { key: 'ask', label: 'Ask', surfaces: ['ask', 'answer'] },
    { key: 'changes', label: 'Changes', surfaces: ['changes'] },
    { key: 'guides', label: 'Guides', surfaces: ['guides', 'guide'] },
  ];

  return (
    <div className="d2-root">
      <header className="d2-topbar">
        <button type="button" className="d2-wordmark" onClick={() => go('/')}>Dunwoody</button>
        <span className="d2-topbar-sub">The Composed Day</span>
        <nav className="d2-topnav" aria-label="Primary">
          {navItems.map((n) => (
            <button key={n.key} type="button" className={`d2-navitem${n.surfaces.includes(surface) ? ' d2-navitem-active' : ''}`}
              aria-current={n.surfaces.includes(surface) ? 'page' : undefined} onClick={() => goSurface(n.key)}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="d2-main">
        {surface === 'today' ? <TodaySurface goSurface={goSurface} followed={followed} toggleFollow={toggleFollow} openAnswer={openAnswer} /> : null}
        {surface === 'map' ? <MapSurface placeId={placeId} setPlaceId={setPlaceId} goSurface={goSurface} followed={followed} toggleFollow={toggleFollow} /> : null}
        {surface === 'week' ? <WeekSurface goSurface={goSurface} followed={followed} /> : null}
        {surface === 'friday' ? <FridaySurface followed={followed} /> : null}
        {surface === 'deadlines' ? <DeadlinesSurface followed={followed} toggleFollow={toggleFollow} /> : null}
        {surface === 'changes' ? <ChangesSurface goMapPlace={goMapPlace} /> : null}
        {surface === 'guides' ? <GuidesIndex goSurface={goSurface} /> : null}
        {surface === 'guide' ? <GuidePage goSurface={goSurface} goMapPlace={goMapPlace} /> : null}
        {surface === 'ask' ? <AskView openAnswer={openAnswer} goSurface={goSurface} /> : null}
        {surface === 'answer' ? <AnswerView answer={answer} goSurface={goSurface} back={() => goSurface('ask')} /> : null}
      </main>

      <nav className="d2-bottomnav" aria-label="Primary">
        {navItems.map((n) => (
          <button key={n.key} type="button" className={`d2-navitem${n.surfaces.includes(surface) ? ' d2-navitem-active' : ''}`}
            aria-current={n.surfaces.includes(surface) ? 'page' : undefined} onClick={() => goSurface(n.key)}>
            {n.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
