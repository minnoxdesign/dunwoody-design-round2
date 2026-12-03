import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../../data/content';
import type { EventItem, PlaceItem } from '../../data/content';
import { go, initialSurface, initialParam } from '../../lib/nav';
import './d5.css';

const SURFACES = ['today', 'map', 'week', 'friday', 'deadlines', 'changes', 'guides', 'guide', 'ask', 'answer'];

function statusClass(s: string) {
  if (s === 'Open') return 'd5-status-open';
  if (s === 'Full') return 'd5-status-full';
  if (s === 'Closed') return 'd5-status-closed';
  if (s === 'Filling') return 'd5-status-filling';
  return '';
}
function fmtChecked(iso: string) {
  const d = new Date(iso + 'T12:00:00');
  return 'Checked ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Direction5() {
  const [surface, setSurface] = useState(() => initialSurface(SURFACES, 'today'));
  const [placeId, setPlaceId] = useState<string | null>(() => initialParam('place'));
  /* Sheets close with Esc (gate protocol A1). */
  useEffect(() => {
    if (!placeId) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setPlaceId(null); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [placeId]);
  const [askId, setAskId] = useState<string | null>(() => initialParam('ask') || 'ask-tree-removal');
  const [mapList, setMapList] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [proofOpen, setProofOpen] = useState<Record<string, boolean>>({});
  const [landed, setLanded] = useState<string | null>(null);
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const [openStep, setOpenStep] = useState<number>(1);
  const [askText, setAskText] = useState('');
  const [askMsg, setAskMsg] = useState<string | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [tipSent, setTipSent] = useState(false);
  const [widen, setWiden] = useState(false);
  const [dlFilter, setDlFilter] = useState<'all' | 'open'>('all');
  const mainRef = useRef<HTMLDivElement>(null);

  const nav = (s: string) => { setSurface(s); setPlaceId(null); setLanded(null); window.scrollTo({ top: 0 }); };
  const openPlace = (id: string) => { setPlaceId(id); };
  const openAnswer = (id: string) => { setAskId(id); setThumb(null); setSurface('answer'); window.scrollTo({ top: 0 }); };
  const submitAsk = () => {
    const raw = askText.trim();
    if (!raw) { setAskMsg('Type a question or tap one above.'); return; }
    const q = raw.toLowerCase();
    if (/(tree|arborist|stump)/.test(q)) { openAnswer('ask-tree-removal'); return; }
    if (/(fence|hedge|wall)/.test(q)) { openAnswer('ask-fence-partial'); return; }
    if (/(daycare|waitlist|waiting pool|childcare|preschool)/.test(q)) { openAnswer('ask-daycare-waitlist'); return; }
    setAskMsg('We cannot source that one. No verified answer in this set covers it, and this desk does not guess.');
  };
  const jumpTo = (id: string) => {
    setLanded(id);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const toggle = (id: string) => setExpanded(e => ({ ...e, [id]: !e[id] }));

  useEffect(() => { if (initialParam('place')) setSurface('map'); if (initialParam('ask')) setSurface('answer'); }, []);

  const place = useMemo(() => content.mapPlaces.find(p => p.id === placeId) || null, [placeId]);
  const hero = content.deadlines.items.find(d => d.id === content.deadlines.heroId)!;
  const dlRest = content.deadlines.items.filter(d => d.id !== hero.id).filter(d => dlFilter === 'all' || d.status === 'Open').sort((a, b) => a.daysLeft - b.daysLeft);
  const urgent = content.deadlines.items.filter(d => d.daysLeft <= 14 && d.id !== hero.id);

  /* ---------- shared pieces ---------- */
  const askField = (scope?: string) => (
    <div style={{ marginTop: 32 }}>
      {scope && <p className="d5-small d5-secondary" style={{ margin: '0 0 8px' }}>{scope}</p>}
      <label className="d5-field-label" htmlFor="d5-ask-input">Ask Dunwoody</label>
      <div className="d5-field-row">
        <input id="d5-ask-input" className="d5-input" value={askText} onChange={e => { setAskText(e.target.value); setAskMsg(null); }} placeholder="Ask about a rule, a place, a deadline" onKeyDown={e => { if (e.key === 'Enter') submitAsk(); }} />
        <button className="d5-submit" onClick={submitAsk}>Ask</button>
      </div>
      {askMsg && <p className="d5-small" style={{ marginTop: 8 }}>{askMsg}</p>}
    </div>
  );

  const EventRow = ({ ev, showDay }: { ev: EventItem; showDay?: boolean }) => (
    <div key={ev.id}>
      <button className="d5-row" onClick={() => toggle(ev.id)} aria-expanded={!!expanded[ev.id]}>
        <span className="d5-row-top">
          <span className="d5-row-time">{ev.time || 'All day'}</span>
          <span className="d5-row-name">{showDay ? ev.dayLabel + ': ' : ''}{ev.name}</span>
          {ev.registrationStatus === 'Full' && <span className="d5-row-status d5-status-full">Full</span>}
        </span>
      </button>
      {expanded[ev.id] && (
        <div className="d5-expand">
          <p>{ev.place}. {ev.registrationStatus}.{ev.ageFit ? ' ' + ev.ageFit + '.' : ''}</p>
          {ev.note && <p>{ev.note}</p>}
          <p>{fmtChecked(ev.checkedDate)}. Status: {ev.verificationStatus}.</p>
          {ev.placeId && <button className="d5-text-action" onClick={() => { setSurface('map'); openPlace(ev.placeId!); }}>Open the place page <span aria-hidden="true"> ›</span></button>}
        </div>
      )}
    </div>
  );

  const CrossLines = () => (
    <nav className="d5-cross" aria-label="More sections">
      <button onClick={() => nav('friday')}>Friday edition: this weekend, for your family <span className="d5-chev" aria-hidden="true">›</span></button>
      <button onClick={() => nav('changes')}>Changes Record <span className="d5-chev" aria-hidden="true">›</span></button>
      <button onClick={() => nav('guides')}>Guides <span className="d5-chev" aria-hidden="true">›</span></button>
      <button onClick={() => nav('ask')}>Ask: scope and top questions <span className="d5-chev" aria-hidden="true">›</span></button>
    </nav>
  );

  const Colophon = () => (
    <footer className="d5-footer">
      <p>{content.meta.assemblyStamp}</p>
      <p>Sources are named on each record. Where a source states no time, no time is shown.</p>
    </footer>
  );

  /* ---------- surfaces ---------- */
  const Today = () => (
    <div>
      <div className="d5-mast-rule" /><div className="d5-mast-gap" /><div className="d5-heavy-rule" />
      <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
      <h1 className="d5-date">{content.meta.editionDateLabel}</h1>
      <p className="d5-mono d5-stamp">{content.meta.assemblyStamp}</p>
      <div className="d5-hairline" />
      <div className="d5-cols3">
        <div className="d5-side">
          <p style={{ margin: '16px 0 8px' }}>{content.today.weather.line}</p>
          <button className="d5-text-action" onClick={() => toggle('wx')} aria-expanded={!!expanded['wx']}>{expanded['wx'] ? 'Hide the basis' : 'See the basis'}</button>
          {expanded['wx'] && <p className="d5-small d5-secondary">{content.today.weather.basis}</p>}
          <div className="d5-hairline" />
          {content.today.disruptionGroup.map((d, i) => (
            <div key={i} style={{ padding: '8px 0' }}>
              <p style={{ margin: '8px 0' }}>{d.text}</p>
              {d.kind === 'couldnt-check' && <p className="d5-small d5-secondary" style={{ margin: 0 }}>{(d as { action?: string }).action}</p>}
            </div>
          ))}
          <button className="d5-row" onClick={() => nav('deadlines')} style={{ background: 'var(--surface-band)', padding: '16px', marginTop: 16 }}>
            <span className="d5-row-top"><span className="d5-row-name" style={{ fontWeight: 700 }}>{content.today.deadlineWarningLine.text}</span><span className="d5-chev" aria-hidden="true">›</span></span>
          </button>
          {askField(content.meta.scopeLineToday)}
        </div>
        <div>
          <h2 className="d5-section-head" style={{ marginTop: 16 }}>Today, in rank order</h2>
          {content.today.shortlist.map(ev => EventRow({ ev }))}
          <div>
            <button className="d5-row" onClick={() => toggle('notyet')} aria-expanded={!!expanded['notyet']}>
              <span className="d5-row-top"><span className="d5-row-time">Dec 1</span><span className="d5-row-name">{content.today.notYetLine.text}</span><span className="d5-row-status">Not yet</span></span>
            </button>
            {expanded['notyet'] && <div className="d5-expand"><p>{content.today.notYetLine.opensLabel}</p><p>{fmtChecked(content.today.notYetLine.checkedDate)}.</p></div>}
          </div>
          <h2 className="d5-section-head">The full day</h2>
          {content.today.fullDayList.map(ev => EventRow({ ev }))}
          <h2 className="d5-section-head">Tomorrow</h2>
          {content.today.tomorrowPreview.map(ev => EventRow({ ev }))}
        </div>
      </div>
      {CrossLines()}{Colophon()}
    </div>
  );

  const PlaceSheet = ({ p }: { p: PlaceItem }) => (
    <>
      <div className="d5-sheet-scrim" onClick={() => setPlaceId(null)} />
      <section className="d5-sheet" role="dialog" aria-modal="true" aria-label={p.livedName}>
        <div className="d5-sheet-scroll">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div>
              <h2 className="d5-sheet-name">{p.livedName}</h2>
              {p.officialName !== p.livedName && <p className="d5-small d5-secondary" style={{ margin: '8px 0 0' }}>{p.officialName}</p>}
              {p.scopeLine && <p className="d5-scope">{p.scopeLine}</p>}
            </div>
            <button className="d5-sheet-close" onClick={() => setPlaceId(null)}>Close</button>
          </div>
          <div className="d5-std-rule" style={{ margin: '16px 0' }} />
          <p style={{ margin: '0 0 8px' }}>{p.statusLine}</p>
          <p className="d5-small d5-secondary" style={{ margin: '0 0 16px' }}>{p.address}</p>
          {p.mentalModelDetails.map((d, i) => (
            <div key={i} style={{ marginBottom: 16 }}>
              <p style={{ margin: '0 0 8px' }}>{d.text}</p>
              <button className="d5-text-action" onClick={() => toggle('mm' + i)} aria-expanded={!!expanded['mm' + i]}>{expanded['mm' + i] ? 'Hide the basis' : 'See the basis'}</button>
              {expanded['mm' + i] && <p className="d5-small d5-secondary" style={{ margin: 0 }}>{d.basis} Status: {d.verificationStatus}.</p>}
            </div>
          ))}
          <p className="d5-small" style={{ fontWeight: 700, margin: '16px 0' }}>
            {p.honesty.checkedDateLine}{p.honesty.freshnessState === 'overdue' ? ' · Overdue' : ''}{p.honesty.freshnessState === 'due' ? ' · Due for recheck' : ''}
          </p>
          <h3 className="d5-section-head">Inside, in visiting order</h3>
          {p.interiorCollapsed ? (
            <p>Interior not shown, last verified Sep 12, 2026. This place has not been re-checked since then, so its zones are not listed.</p>
          ) : p.interiorZones.length ? p.interiorZones.map((z, i) => (
            <div className="d5-zone-row" key={i}><b>{z.label}</b><span className="d5-small d5-secondary">{z.detail}</span></div>
          )) : <p className="d5-small d5-secondary">No interior zones are listed for this place in the sources checked.</p>}
          {p.standingTable && <>
            <h3 className="d5-section-head">Standing facts</h3>
            {p.standingTable.map((r, i) => <div className="d5-table-row" key={i}><span>{r.label}</span><span style={{ textAlign: 'right' }}>{r.value}</span></div>)}
            {p.standingTableNote && <p className="d5-small d5-secondary">{p.standingTableNote}</p>}
          </>}
          {p.gapField && <div className="d5-band"><p style={{ margin: '0 0 8px', fontWeight: 700 }}>{p.gapField.label}</p><p style={{ margin: '0 0 8px' }}>{p.gapField.gapText}</p><p className="d5-small d5-secondary" style={{ margin: 0 }}>{p.gapField.contactText}</p></div>}
          {p.id === 'dunwoody-nature-center' && <div className="d5-band"><p style={{ margin: 0 }}>Programs could not be checked for today. Grounds are open sunrise to sunset. Call 770-394-3322 for programs.</p></div>}
          <button className="d5-text-action" onClick={() => setProofOpen(s => ({ ...s, sheet: !s.sheet }))} aria-expanded={!!proofOpen.sheet}>{proofOpen.sheet ? 'Hide proof' : 'See proof'}</button>
          {proofOpen.sheet && <div className="d5-band-receipt">
            <div className="d5-receipt-row"><span className="d5-mono">Checked</span><p>{p.honesty.checkedDateLine}. Cadence: {p.honesty.cadenceClass}. Status: {p.honesty.verificationStatus}.</p></div>
            {p.honesty.verificationNote && <div className="d5-receipt-row"><span className="d5-mono">Note</span><p>{p.honesty.verificationNote}</p></div>}
            {p.coordinateBasis && <div className="d5-receipt-row"><span className="d5-mono">Position</span><p>{p.coordinateBasis}</p></div>}
            {!p.coordinateBasis && <div className="d5-receipt-row"><span className="d5-mono">Position</span><p>No verified coordinates in this set. The address above is this place&apos;s geographic key, so it appears in list parity only.</p></div>}
          </div>}
          <p className="d5-small d5-secondary">Something wrong here? Use Fix this on the place record and the correction joins the Changes Record queue.</p>
        </div>
        <div className="d5-sheet-bar">
          {p.phone ? <a className="d5-btn" href={'tel:' + p.phone.replace(/[^0-9]/g, '')}>Call {p.phone}</a>
            : <button className="d5-btn" onClick={() => setPlaceId(null)}>Get directions to {p.livedName}</button>}
        </div>
      </section>
    </>
  );

  const D5_MAP_POS: Record<string, { x: number; y: number }> = {
    'mill-glen-club': { x: 66, y: 11 },
    'dunwoody-nature-center': { x: 36, y: 26 },
    'st-jude-the-apostle': { x: 20, y: 44 },
    'dunwoody-library': { x: 64, y: 41 },
    'dha-farmers-market-site': { x: 70, y: 59 },
    'city-hall': { x: 34, y: 61 },
    'brook-run-park': { x: 68, y: 78 },
    'spruill-gallery': { x: 30, y: 84 },
  };
  const D5_MAP_MAJOR = new Set(['brook-run-park', 'dunwoody-nature-center', 'dunwoody-library']);

  const MapSurface = () => {
    const withCoords = content.mapPlaces.filter(p => p.schematicHint);
    return (
      <div>
        <div className="d5-heavy-rule" />
        <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
        <h1 className="d5-h2">Map: Mill Glen to Brook Run</h1>
        <p className="d5-small d5-secondary">9 places. Checked Nov 28, 2026. Place names are set by rank: the name is the pin. Dunwoody Village has no verified coordinates in this set, so it appears in the list only, keyed by its address.</p>
        <div className="d5-chips">
          {['Places', 'Parks and nature', 'Civic and library', 'Faith and worship'].map((c, i) => <span key={c} className="d5-chip" aria-hidden="true">{c}{i === 0 ? ' · 9' : ''}</span>)}
        </div>
        <div className="d5-map-flex">
          <div className="d5-map-wrap">
            {!mapList ? (
              <div className="d5-map-base" role="img" aria-label="Typographic map of Dunwoody places, names set at their verified positions over a quiet street base">
                <div className="d5-map-band" />
                {withCoords.map(p => {
                  const pos = D5_MAP_POS[p.id] || p.schematicHint!;
                  const minor = !D5_MAP_MAJOR.has(p.id);
                  return (
                    <button key={p.id} className={'d5-place-label' + (minor ? ' d5-place-label--minor' : '')} style={{ left: pos.x + '%', top: pos.y + '%' }} onClick={() => openPlace(p.id)}>
                      <b>{p.livedName}</b><span className="d5-place-class">{p.placeClass}</span>
                      {p.honesty.freshnessState === 'overdue' && <span className="d5-over"> Overdue</span>}
                    </button>
                  );
                })}
                <button className="d5-map-list-btn" aria-pressed={false} onClick={() => setMapList(true)}>List</button>
              </div>
            ) : (
              <div>
                <p className="d5-mono" style={{ margin: '16px 0 8px' }}>List order, north to south as listed</p>
                {content.mapPlaces.map(p => (
                  <button key={p.id} className="d5-row" onClick={() => openPlace(p.id)}>
                    <span className="d5-row-top"><span className="d5-row-name" style={{ fontWeight: 700 }}>{p.livedName}</span><span className="d5-chev" aria-hidden="true">›</span></span>
                    <span className="d5-row-meta" style={{ marginLeft: 0 }}>{p.address}. {p.honesty.checkedDateLine}{p.honesty.freshnessState === 'overdue' ? ' · Overdue' : ''}</span>
                  </button>
                ))}
                <button className="d5-map-list-btn" style={{ position: 'static', marginTop: 16 }} aria-pressed={true} onClick={() => setMapList(false)}>Map</button>
              </div>
            )}
          </div>
          <div>
            <h2 className="d5-section-head" style={{ marginTop: 0 }}>All 9 places</h2>
            {content.mapPlaces.map(p => (
              <button key={p.id} className="d5-row" onClick={() => openPlace(p.id)}>
                <span className="d5-row-top"><span className="d5-row-name">{p.livedName}</span><span className="d5-chev" aria-hidden="true">›</span></span>
                <span className="d5-row-meta" style={{ marginLeft: 0 }}>{p.statusLine}</span>
              </button>
            ))}
          </div>
        </div>
        {askField("Search the map by place name, or ask a question.")}
        {CrossLines()}{Colophon()}
      </div>
    );
  };

  const Week = () => {
    const byId = (id: string) => content.week.events.find(e => e.id === id)!;
    const household = (ev: EventItem) => !widen || ev.ageFit === 'All ages' || (ev.ageFit || '').includes('children') || ev.ageFit === 'Parish families';
    return (
      <div>
        <div className="d5-heavy-rule" />
        <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
        <h1 className="d5-h2">This week, {content.week.rangeLabel}</h1>
        <p className="d5-mono d5-stamp">Checked Nov 28, 2026</p>
        <div className="d5-chips">
          <button className="d5-chip" aria-pressed={!widen} onClick={() => setWiden(false)}>Household filter on</button>
          <button className="d5-chip" aria-pressed={widen} onClick={() => setWiden(true)}>Show all 21 events</button>
          <button className="d5-chip" onClick={() => nav('friday')}>Friday edition ›</button>
        </div>
        <div className="d5-rail" role="navigation" aria-label="Jump to a day">
          {content.week.days.map(d => <button key={d.date} aria-current={landed === 'day-' + d.date} aria-label={d.dayLabel} onClick={() => jumpTo('day-' + d.date)}>{d.dayLabel.slice(0, 3) + ' ' + parseInt(d.date.slice(8), 10)}</button>)}
        </div>
        <button className="d5-row" onClick={() => nav('deadlines')} style={{ background: 'var(--surface-band)', padding: 16 }}>
          <span className="d5-row-top"><span className="d5-row-name" style={{ fontWeight: 700 }}>Deadline in this window: School Choice closes Fri Dec 11, 11 days left</span><span className="d5-chev" aria-hidden="true">›</span></span>
        </button>
        <div className="d5-week-grid">
          {content.week.days.map(d => {
            const evs = d.eventIds.map(byId).filter(household);
            const nothing = d.nothingId ? content.week.dayNothings.find(n => n.id === d.nothingId) : null;
            return (
              <section key={d.date} id={'day-' + d.date} className={landed === 'day-' + d.date ? 'd5-landed' : ''}>
                <h2 className="d5-day-head">{d.dayLabel}</h2>
                {evs.length ? evs.map(ev => EventRow({ ev })) : <p style={{ padding: '16px 0' }}>Nothing for the household this day under the current filter.</p>}
                {nothing && <div className="d5-band"><p style={{ margin: '0 0 8px' }}>{nothing.text}</p>{nothing.nextOccurrence && <p className="d5-small" style={{ margin: 0 }}>{nothing.nextOccurrence}</p>}</div>}
              </section>
            );
          })}
        </div>
        {CrossLines()}{Colophon()}
      </div>
    );
  };

  const Friday = () => (
    <div>
      <div className="d5-friday-band">
        <p className="d5-mono">{content.fridayEdition.assembledAtLabel}</p>
        <h1 className="d5-friday-title">{content.fridayEdition.headline}</h1>
        <p className="d5-small" style={{ margin: 0 }}>Assembled Fri evening. A Saturday reader sees Friday assembly, stated here.</p>
      </div>
      <div className="d5-friday-grid">
        <div><h2 className="d5-section-head" style={{ marginTop: 0 }}>Saturday, Dec 5</h2>{content.fridayEdition.saturday.map(ev => EventRow({ ev }))}</div>
        <div><h2 className="d5-section-head" style={{ marginTop: 0 }}>Sunday, Dec 6</h2>{content.fridayEdition.sunday.map(ev => EventRow({ ev }))}</div>
      </div>
      <div className="d5-heavy-rule" style={{ margin: '32px 0 16px' }} />
      <button className="d5-row" onClick={() => nav('deadlines')}><span className="d5-row-top"><span className="d5-row-name" style={{ fontWeight: 700 }}>{content.fridayEdition.prepLine.text}</span><span className="d5-chev" aria-hidden="true">›</span></span></button>
      <p style={{ margin: '16px 0 8px' }}>{content.fridayEdition.weatherFallbackLine.text}</p>
      <button className="d5-text-action" onClick={() => toggle('fb')} aria-expanded={!!expanded['fb']}>{expanded['fb'] ? 'Hide the basis' : 'See the basis'}</button>
      {expanded['fb'] && <p className="d5-small d5-secondary">{content.fridayEdition.weatherFallbackLine.basis}</p>}
      {content.fridayEdition.excludedForFit.map((x, i) => <div className="d5-band" key={i}><p style={{ margin: 0 }}><b>Left out for fit:</b> {x.name}. {x.reason}</p></div>)}
      <button className="d5-text-action" onClick={() => nav('week')}>Back to the full week</button>
      {Colophon()}
    </div>
  );

  const DeadlineRow = ({ d }: { d: (typeof content.deadlines.items)[number] }) => (
    <div>
      <button className="d5-dl-row" onClick={() => toggle('dl' + d.id)} aria-expanded={!!expanded['dl' + d.id]} style={d.status === 'Full' ? { background: 'var(--surface-band)' } : undefined}>
        <span className="d5-dl-days">{d.daysLeft}<span>days left</span></span>
        <span><span className="d5-dl-main">{d.title}. {d.institution}.</span><span className="d5-dl-sub" style={{ display: 'block' }}>{d.whoFor}. Closes {d.dateLabel}.{d.fillsEarlyFlag === 'pattern' ? ' Date carried as a pattern, not a freshly confirmed cliff.' : ''}</span></span>
        <span className={'d5-dl-status ' + statusClass(d.status)}>{d.status}</span>
      </button>
      {expanded['dl' + d.id] && <div className="d5-dl-expand" style={{ padding: '8px 0 16px' }}>
        <p style={{ margin: '0 0 8px' }}>{d.action}.</p>
        {d.note && <p style={{ margin: '0 0 8px' }}>{d.note}</p>}
        {d.nextWindowOrContact && <p style={{ margin: '0 0 8px' }}>{d.nextWindowOrContact}</p>}
        <p style={{ margin: 0 }}>{d.firstVerifiedDate ? 'First verified ' + fmtChecked(d.firstVerifiedDate).replace('Checked ', '') + '. ' : ''}{fmtChecked(d.checkedDate)}. Status: {d.verificationStatus}.</p>
      </div>}
    </div>
  );

  const Deadlines = () => (
    <div>
      <div className="d5-heavy-rule" />
      <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
      <h1 className="d5-h2">Deadlines for your household</h1>
      <p className="d5-small d5-secondary">{content.deadlines.scopeLine}</p>
      <div className="d5-heavy-rule" style={{ marginTop: 24 }} />
      <div className="d5-hero-block">
        <div className="d5-hero-num">{hero.daysLeft}<small>days left</small></div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: '0 0 8px', fontWeight: 700, fontSize: 20, lineHeight: '28px' }}>{hero.title}</p>
          <p className="d5-small" style={{ margin: '0 0 8px' }}>{hero.institution}. {hero.whoFor}. Closes {hero.dateLabel}. <span className={statusClass(hero.status)} style={{ fontWeight: 700 }}>{hero.status}</span></p>
          <p className="d5-small d5-secondary" style={{ margin: '0 0 16px' }}>{hero.action}. {fmtChecked(hero.checkedDate)}.</p>
          <button className="d5-btn" onClick={() => toggle('hero')} aria-expanded={!!expanded['hero']}>{expanded['hero'] ? 'Hide details' : 'Register: School Choice'}</button>
          {expanded['hero'] && <p className="d5-small" style={{ marginTop: 16 }}>{hero.note} {hero.nextWindowOrContact}</p>}
        </div>
      </div>
      {urgent.length > 0 && <div className="d5-band" style={{ marginTop: 0 }}><p className="d5-mono" style={{ margin: '0 0 8px' }}>Urgent, 14 days or fewer</p>{urgent.map(d => DeadlineRow({ d }))}</div>}
      <div className="d5-chips">
        <button className="d5-chip" aria-pressed={dlFilter === 'all'} onClick={() => setDlFilter('all')}>All deadlines · {content.deadlines.items.length}</button>
        <button className="d5-chip" aria-pressed={dlFilter === 'open'} onClick={() => setDlFilter('open')}>Open only</button>
        <button className="d5-chip" disabled>February camps and spring swim: nearest date in the full list · 0 shown separately</button>
      </div>
      <h2 className="d5-section-head">Next 45 days and beyond, by days left</h2>
      {dlRest.map(d => DeadlineRow({ d }))}
      {askField("Search deadlines, or ask about a date.")}
      {CrossLines()}{Colophon()}
    </div>
  );

  const Changes = () => (
    <div>
      <div className="d5-heavy-rule" />
      <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
      <h1 className="d5-h2">Changes Record</h1>
      <p className="d5-small d5-secondary" style={{ margin: 0 }}>Checked weekly. Last checked Nov 28, 2026. Coverage: the monitored Dunwoody sources in the project census. A change outside those sources is not in this record.</p>
      <div className="d5-changes-grid">
        <div>
          {content.changes.map((c, idx) => (
            <div key={c.id}>
              <button className="d5-change" onClick={() => toggle('ch' + c.id)} aria-expanded={!!expanded['ch' + c.id]}>
                {idx === 0 && <span className="d5-newest-tag">Newest change</span>}
                <span style={{ display: 'block' }}><span className="d5-change-state">{c.state}</span>{' '}
                <span style={{ fontSize: 16 }}>{c.name}</span></span>
                <span className="d5-small d5-secondary" style={{ display: 'block', marginTop: 8 }}>{c.area}. {c.eventDateLabel}. {c.firstSeenLabel || ''}</span>
                {c.latenessLine && <span className="d5-small" style={{ display: 'block', marginTop: 8 }}>{c.latenessLine}</span>}
              </button>
              {expanded['ch' + c.id] && <div style={{ padding: '0 0 16px' }}><p className="d5-small" style={{ margin: 0 }}>{c.basisLine} Verified {fmtChecked(c.verifiedDate).replace('Checked ', '')}. Status: {c.verificationStatus}.</p></div>}
              {c.correctionNote && <div className="d5-correction"><p style={{ margin: 0 }}><em>Correction.</em> {c.correctionNote.text}</p></div>}
            </div>
          ))}
        </div>
        <aside>
          <p className="d5-small" style={{ margin: '0 0 8px' }}><b>Coming:</b> {content.changes.filter(c => c.state === 'Coming').length}. Nearest: JETSET Pilates, January 2027, no day projected.</p>
          <p className="d5-small" style={{ margin: '0 0 16px' }}><b>Closed:</b> {content.changes.filter(c => c.state === 'Closed').length}. Wasabi House, closed Jun 14, 2026.</p>
          {!tipOpen && <button className="d5-row" onClick={() => setTipOpen(true)}><span className="d5-row-top"><span className="d5-row-name">Tip us: a change we have not recorded</span><span className="d5-chev" aria-hidden="true">›</span></span></button>}
          {tipOpen && !tipSent && <div className="d5-band"><label className="d5-field-label" htmlFor="d5-tip">What changed, and where</label><div className="d5-field-row"><input id="d5-tip" className="d5-input" placeholder="Place and what changed" /><button className="d5-submit" onClick={() => setTipSent(true)}>Send</button></div></div>}
          {tipSent && <div className="d5-band"><p style={{ margin: 0 }}>Sending complete. Your tip joins the check queue. It is not published until it is verified.</p></div>}
        </aside>
      </div>
      {CrossLines()}{Colophon()}
    </div>
  );

  const GuidesIndex = () => (
    <div>
      <div className="d5-mast-rule" /><div className="d5-mast-gap" /><div className="d5-heavy-rule" />
      <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
      <h1 className="d5-date" style={{ fontSize: 32, lineHeight: '36px' }}>Guides</h1>
      <div className="d5-band">
        <p className="d5-mono" style={{ margin: '0 0 8px' }}>Featured, household first year</p>
        <button className="d5-row" style={{ border: 'none', padding: 0 }} onClick={() => nav('guide')}>
          <span className="d5-row-top"><span className="d5-row-name" style={{ fontSize: 20, fontWeight: 700 }}>{content.guides.featuredGuide.title}</span><span className="d5-chev" aria-hidden="true">›</span></span>
          <span className="d5-row-meta" style={{ marginLeft: 0 }}>{content.guides.featuredGuide.whoFor}. 6 steps. {content.guides.featuredGuide.checkedDateLine}.</span>
          <span className="d5-small" style={{ display: 'block', marginTop: 8 }}>{content.guides.featuredGuide.outcomeLine}</span>
        </button>
      </div>
      {content.guides.indexGroups.map(g => (
        <section key={g.group}>
          <h2 className="d5-section-head">{g.group}</h2>
          {g.guides.map(gu => (
            <button key={gu.id} className="d5-row" onClick={() => { if (gu.id === 'guide-new-resident-index') nav('guide'); }}>
              <span className="d5-row-top"><span className="d5-row-name" style={{ fontSize: 20 }}>{gu.title}</span>{gu.id === 'guide-new-resident-index' && <span className="d5-chev" aria-hidden="true">›</span>}</span>
              <span className="d5-row-meta" style={{ marginLeft: 0 }}>{gu.whoFor}. {fmtChecked(gu.checkedDate)}. {gu.stepCount ? gu.stepCount + ' steps' : 'No fixed steps: ' + gu.depth.split('.')[0] + '.'}</span>
            </button>
          ))}
        </section>
      ))}
      <p className="d5-small d5-secondary">{content.guides.v1SetNote}</p>
      {askField("Ask about a guide topic.")}
      {CrossLines()}{Colophon()}
    </div>
  );

  const GuidePage = () => {
    const g = content.guides.featuredGuide;
    const doneCount = g.steps.filter(s => doneSteps[s.order]).length;
    return (
      <div>
        <div className="d5-heavy-rule" />
        <button className="d5-text-action" onClick={() => nav('guides')}>‹ All guides</button>
        <h1 className="d5-section-head" style={{ marginTop: 8, fontSize: 24 }}>{g.title}</h1>
        <p className="d5-small d5-secondary" style={{ margin: 0 }}>For: {g.whoFor}. {g.checkedDateLine}. Recheck class: Core, monthly.</p>
        <p className="d5-lead" style={{ margin: '16px 0 24px' }}>{g.outcomeLine}</p>
        <div className="d5-guide-grid">
          <div className="d5-idxcol">
            <p className="d5-mono" style={{ margin: '0 0 8px' }}>Step index. {doneCount} of 6 filled.</p>
            {g.steps.map(s => (
              <button key={s.order} className="d5-step-idx" onClick={() => { setOpenStep(s.order); jumpTo('step-' + s.order); }}>
                <span className={'d5-step-num' + (doneSteps[s.order] ? ' done' : '')}>{s.order}</span>
                <span className="d5-step-title">{s.title}</span><span className="d5-leader" /><span className="d5-small">{doneSteps[s.order] ? 'Done' : 'Step ' + s.order}</span>
              </button>
            ))}
            <button className="d5-row" onClick={() => nav('deadlines')} style={{ marginTop: 16 }}><span className="d5-row-top"><span className="d5-row-name" style={{ fontWeight: 700 }}>Live cliff in this guide: School Choice closes Dec 11</span><span className="d5-chev" aria-hidden="true">›</span></span></button>
            <button className="d5-row" onClick={() => { setSurface('map'); openPlace('brook-run-park'); }}><span className="d5-row-top"><span className="d5-row-name">Related place: Brook Run Park</span><span className="d5-chev" aria-hidden="true">›</span></span></button>
            {doneCount === 6 && <p className="d5-lead" style={{ marginTop: 24 }}>You are set up. Today carries it from here.</p>}
          </div>
          <div>
            {g.steps.map(s => (
              <section key={s.order} id={'step-' + s.order} className={landed === 'step-' + s.order ? 'd5-landed' : ''} style={{ marginBottom: 48 }}>
                <h2 className="d5-day-head" style={{ display: 'flex', gap: 16, alignItems: 'center' }}><span className={'d5-step-num' + (doneSteps[s.order] ? ' done' : '')}>{s.order}</span> {s.title}</h2>
                {(openStep === s.order || true) && <div className="d5-step-body d5-reading">
                  <p>{s.answer}</p>
                  <p className="d5-small d5-secondary" style={{ fontSize: 14 }}>{fmtChecked(s.checkedDate)}. Status: {s.verificationStatus}.</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="d5-chip" aria-pressed={!!doneSteps[s.order]} onClick={() => setDoneSteps(d => ({ ...d, [s.order]: !d[s.order] }))}>{doneSteps[s.order] ? 'Done. Tap to undo' : 'Mark this step done'}</button>
                    {s.order === 5 && <button className="d5-chip" onClick={() => nav('deadlines')}>Open Deadlines ›</button>}
                    {s.order === 6 && <button className="d5-chip" onClick={() => { setSurface('map'); openPlace('brook-run-park'); }}>Open the place page ›</button>}
                    {s.order !== 5 && s.order !== 6 && <span className="d5-chip" aria-hidden="true">{s.action}</span>}
                  </div>
                </div>}
              </section>
            ))}
          </div>
        </div>
        {Colophon()}
      </div>
    );
  };

  const AskView = () => (
    <div className="d5-answer-col">
      <div className="d5-heavy-rule" />
      <button className="d5-word" onClick={() => go('/')}>The Dunwoody Broadsheet</button>
      <h1 className="d5-h2">Ask</h1>
      <p className="d5-small" style={{ margin: '0 0 8px' }}>Answers from Dunwoody verified sources only. Every answer shows its source.</p>
      <p className="d5-small d5-secondary" style={{ margin: '0 0 16px' }}>If we cannot source it, we will say so and tell you who can help.</p>
      {askField()}
      <h2 className="d5-section-head">Top questions</h2>
      {content.ask.map(a => (
        <button key={a.id} className="d5-row" onClick={() => openAnswer(a.id)}>
          <span className="d5-row-top"><span className="d5-row-name">{a.question}</span><span className="d5-chev" aria-hidden="true">›</span></span>
          <span className="d5-row-meta" style={{ marginLeft: 0 }}>{a.answerType === 'cited' ? 'Cited answer' : a.answerType === 'partial' ? 'Partial answer' : 'No public source answer'}</span>
        </button>
      ))}
      {Colophon()}
    </div>
  );

  const AnswerView = () => {
    const a = content.ask.find(x => x.id === askId) || content.ask[0];
    const key = 'ans' + a.id;
    return (
      <div className="d5-answer-col">
        <div className="d5-heavy-rule" />
        <button className="d5-text-action" onClick={() => nav('ask')}>‹ Ask another question</button>
        <p className="d5-mono" style={{ margin: '16px 0 8px' }}>{a.question}</p>
        {a.verificationLabel && <p className="d5-small" style={{ fontWeight: 700, margin: '0 0 8px' }}>{a.verificationLabel}</p>}
        <h1 className="d5-h2" style={{ fontSize: 32 }}>{a.plainAnswer}</h1>
        {a.whatThisMeans && <p className="d5-lead">{a.whatThisMeans}</p>}
        {a.gapStatement && <p className="d5-reading">{a.gapStatement}</p>}
        {a.receipt ? <>
          <button className="d5-text-action" onClick={() => setProofOpen(s => ({ ...s, [key]: !s[key] }))} aria-expanded={!!proofOpen[key]}>{proofOpen[key] ? 'Hide the source' : 'See the source +'}</button>
          <p className="d5-small" style={{ margin: 0 }}>{fmtChecked(a.receipt.checkedDate)}.</p>
          {proofOpen[key] && <div className="d5-band-receipt">
            <div className="d5-receipt-row"><span className="d5-mono">Source</span><p>{a.receipt.sourceName}</p></div>
            <div className="d5-receipt-row"><span className="d5-mono">Owner</span><p>{a.receipt.owner}</p></div>
            <div className="d5-receipt-row"><span className="d5-mono">Exact section</span><p>{a.receipt.exactSection}</p></div>
            <div className="d5-receipt-row"><span className="d5-mono">Passage summary</span><p>{a.receipt.passageSummary}</p></div>
            <div className="d5-receipt-row"><span className="d5-mono">Date we checked</span><p>{fmtChecked(a.receipt.checkedDate)}</p></div>
            {a.receipt.officialLink && <div className="d5-receipt-row"><span className="d5-mono">Official link</span><p><a href={a.receipt.officialLink} target="_blank" rel="noreferrer" style={{ color: 'var(--action)', fontWeight: 700 }}>Open the official page</a></p></div>}
          </div>}
        </> : <p className="d5-small" style={{ margin: '16px 0 0' }}>No receipt exists for this answer, because no public source exists. That is the answer&apos;s proof state, stated plainly.</p>}
        {a.nearestSourceableFact && <p style={{ marginTop: 16 }}>{a.nearestSourceableFact}</p>}
        {a.directContact && <p style={{ marginTop: 16 }}>{a.directContact}</p>}
        <div style={{ marginTop: 24 }}>
          {a.answerType === 'no-public-source'
            ? <a className="d5-btn" href="tel:7703962973">Call Dunwoody Prep, 770-396-2973</a>
            : <button className="d5-btn" onClick={() => nav('deadlines')}>Open Deadlines</button>}
        </div>
        <div className="d5-thumbs">
          <button className="d5-chip" aria-pressed={thumb === 'helpful'} onClick={() => setThumb('helpful')}>{thumb === 'helpful' ? 'Marked helpful' : 'Helpful'}</button>
          <button className="d5-chip" aria-pressed={thumb === 'not'} onClick={() => setThumb('not')}>{thumb === 'not' ? 'Marked not helpful' : 'Not helpful'}</button>
        </div>
        <div className="d5-chips" style={{ marginTop: 32 }}>
          {content.ask.filter(x => x.id !== a.id).map(x => <button key={x.id} className="d5-chip" onClick={() => openAnswer(x.id)}>{x.question}</button>)}
        </div>
        {Colophon()}
      </div>
    );
  };

  return (
    <div className="d5-root" ref={mainRef}>
      <div className="d5-shell">
        {surface === 'today' && Today()}
        {surface === 'map' && MapSurface()}
        {surface === 'week' && Week()}
        {surface === 'friday' && Friday()}
        {surface === 'deadlines' && Deadlines()}
        {surface === 'changes' && Changes()}
        {surface === 'guides' && GuidesIndex()}
        {surface === 'guide' && GuidePage()}
        {surface === 'ask' && AskView()}
        {surface === 'answer' && AnswerView()}
      </div>
      {place && surface === 'map' && PlaceSheet({ p: place })}
      {place && surface !== 'map' && PlaceSheet({ p: place })}
      <nav className="d5-nav" aria-label="Main">
        <div className="d5-nav-in">
          {([['today', 'Today'], ['map', 'Map'], ['week', 'Week'], ['deadlines', 'Deadlines']] as const).map(([k, label]) => (
            <button key={k} aria-current={surface === k || (k === 'week' && surface === 'friday') ? 'page' : undefined} onClick={() => nav(k)}><span>{label}</span></button>
          ))}
        </div>
      </nav>
    </div>
  );
}
