import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { content } from '../../data/content';
import type { AskAnswer, ChangeEntry, DeadlineItem, EventItem, PlaceItem } from '../../data/content';
import { go, initialParam, initialSurface } from '../../lib/nav';
import './d1.css';

const SURFACES = ['today', 'map', 'week', 'friday', 'deadlines', 'changes', 'guides', 'guide', 'ask', 'answer'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[(m || 1) - 1]} ${d}, ${y}`;
}
function checkedLine(iso: string): string { return `Checked ${fmtDate(iso)}`; }
function statusClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('full')) return 'd1-status d1-status-full';
  if (s === 'open' || s.startsWith('open')) return 'd1-status d1-status-open';
  if (s.includes('filling')) return 'd1-status d1-status-filling';
  if (s.includes('waitlist')) return 'd1-status d1-status-waitlist';
  if (s.includes('closed')) return 'd1-status d1-status-closed';
  return 'd1-status';
}

/* The one Block. Fields in fixed order: header, body, status, source, one action.
   Tap body expands proof in place. Tap action or chevron navigates. No exceptions. */
function Block(props: {
  id: string; type: string; title: string; time?: string | null; promoted?: boolean; hero?: boolean;
  body?: ReactNode; bodyLarge?: boolean; status?: ReactNode; statusCls?: string;
  source?: ReactNode; actionLabel?: string; onAction?: () => void; filledAction?: boolean;
  proof?: ReactNode; expanded: boolean; onToggle: () => void; settled?: boolean; urgentRule?: boolean;
  shareId?: string; onShare?: (id: string) => void; extra?: ReactNode;
}) {
  const p = props;
  return (
    <article className={`d1-block${p.hero ? ' d1-block-hero' : ''}${p.settled ? ' d1-block-settled' : ''}${p.urgentRule ? ' d1-status-urgent-rule' : ''}`}>
      <button type="button" className="d1-block-main" onClick={p.onToggle} aria-expanded={p.proof ? p.expanded : undefined} aria-label={`${p.title}. ${p.proof ? (p.expanded ? 'Hide proof' : 'Show proof') : ''}`}>
        <span className="d1-block-head">
          <span className="d1-block-type">{p.type}</span>
          {p.time ? <span className="d1-block-time">{p.time}</span> : null}
        </span>
        <span className={`d1-block-title${p.promoted ? ' d1-block-title-promoted' : ''}`}>{p.title}</span>
        {p.body ? <span className={p.bodyLarge ? 'd1-block-body-large' : 'd1-block-body'}>{p.body}</span> : null}
        {p.status ? <span className={p.statusCls || 'd1-status'}>{p.status}</span> : null}
        {p.source ? <span className="d1-source">{p.source}</span> : null}
      </button>
      {p.extra}
      {p.expanded && p.proof ? <div className="d1-proof">{p.proof}</div> : null}
      {(p.actionLabel && p.onAction) || p.shareId ? (
        <div className="d1-block-foot">
          {p.actionLabel && p.onAction ? (
            p.filledAction
              ? <button type="button" className="d1-btn-primary" onClick={p.onAction}>{p.actionLabel}</button>
              : <button type="button" className="d1-action-text" onClick={p.onAction}>{p.actionLabel}<span aria-hidden="true">›</span></button>
          ) : <span />}
          {p.shareId && p.onShare ? <button type="button" className="d1-share-btn" onClick={() => { const fn = p.onShare; const id = p.shareId; if (fn && id) fn(id); }}>Share block</button> : null}
        </div>
      ) : null}
    </article>
  );
}

/* Schematic label placements. Pins stay exactly on their schematicHint points;
   only labels move. Each label fans out to the side of its pin that has clear
   space, the way a labeled diagram staggers callouts in a tight cluster, so no
   pin glyph ever sits on a label and every label stays fully readable. */
const LABEL_POS: Record<string, string> = {
  'mill-glen-club': 'd1-lbl-above',
  'dunwoody-nature-center': 'd1-lbl-below',
  'st-jude-the-apostle': 'd1-lbl-above',
  'dunwoody-library': 'd1-lbl-left d1-lbl-nudge-up',
  'dunwoody-village': 'd1-lbl-left d1-lbl-vtop d1-lbl-start',
  'city-hall': 'd1-lbl-below d1-lbl-align-end d1-lbl-shift-l',
  'spruill-gallery': 'd1-lbl-below',
  'dha-farmers-market-site': 'd1-lbl-above',
  'brook-run-park': 'd1-lbl-below',
};

function SourceLine({ name, iso, extra }: { name: string; iso: string; extra?: string }) {
  return <>{name} · <span className="d1-mono">{checkedLine(iso)}</span>{extra ? ` · ${extra}` : ''}</>;
}

export default function Direction1() {
  const [surface, setSurface] = useState<string>(() => initialSurface(SURFACES, 'today'));
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [placeId, setPlaceId] = useState<string | null>(() => initialParam('place'));
  /* Sheets close with Esc (gate protocol A1). */
  useEffect(() => {
    if (!placeId) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setPlaceId(null); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [placeId]);
  const [mapMode, setMapMode] = useState<'map' | 'list'>('map');
  const [mapClass, setMapClass] = useState<string>('All');
  const [askId, setAskId] = useState<string>(() => initialParam('ask') || content.ask[0].id);
  const [askQuery, setAskQuery] = useState('');
  const [askMiss, setAskMiss] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [thumb, setThumb] = useState<string | null>(null);
  const [deadlineFilter, setDeadlineFilter] = useState<string>('All');
  const [fridayFilter, setFridayFilter] = useState<string>('Household');
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [sharedNote, setSharedNote] = useState('');
  const [todayRefreshing, setTodayRefreshing] = useState(false);
  const dayRefs = useRef<Record<string, HTMLElement | null>>({});

  const toggle = (id: string) => setExpanded((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const isOpen = (id: string) => expanded.has(id);
  const nav = (s: string) => { setSurface(s); setAskMiss(false); window.scrollTo({ top: 0 }); };
  const openPlace = (id: string) => { setPlaceId(id); if (surface !== 'map') nav('map'); };
  const openAnswer = (id: string) => { setAskId(id); setReceiptOpen(false); setThumb(null); nav('answer'); };
  const share = (id: string) => {
    const url = `${window.location.origin}/1?s=${surface}&block=${id}`;
    if (navigator.clipboard) { navigator.clipboard.writeText(url).catch(() => undefined); }
    setSharedNote('Block link copied. It carries its source with it.');
    window.setTimeout(() => setSharedNote(''), 3200);
  };

  const heroDeadline = content.deadlines.items.find((d) => d.id === content.deadlines.heroId) || content.deadlines.items[0];
  const selectedPlace = content.mapPlaces.find((p) => p.id === placeId) || null;
  const selectedAnswer = content.ask.find((a) => a.id === askId) || content.ask[0];
  const eventById = useMemo(() => { const m = new Map<string, EventItem>(); content.week.events.forEach((e) => m.set(e.id, e)); return m; }, []);

  /* ---------- shared block renderers ---------- */
  const eventBlock = (e: EventItem, keyPrefix: string) => (
    <Block key={`${keyPrefix}-${e.id}`} id={`${keyPrefix}-${e.id}`} type="Event" title={e.name} time={e.time}
      body={<>{e.place}{e.ageFit ? <><br />{e.ageFit}</> : null}</>}
      status={e.registrationStatus} statusCls={statusClass(e.registrationStatus)}
      source={<SourceLine name={`Source ${e.sourceId}`} iso={e.checkedDate} extra={e.verificationStatus} />}
      proof={e.note ? <p>{e.note}</p> : <p>{checkedLine(e.checkedDate)}. Status: {e.registrationStatus}.</p>}
      expanded={isOpen(`${keyPrefix}-${e.id}`)} onToggle={() => toggle(`${keyPrefix}-${e.id}`)}
      actionLabel={e.placeId ? 'Open place' : undefined} onAction={e.placeId ? () => openPlace(e.placeId!) : undefined}
      shareId={`${keyPrefix}-${e.id}`} onShare={share} />
  );

  const deadlineBlock = (d: DeadlineItem, hero = false) => (
    <Block key={d.id} id={d.id} type="Deadline" title={`${d.title}, ${d.institution}`} time={hero ? undefined : `${d.daysLeft} days`}
      hero={hero} promoted={hero} urgentRule={!hero && d.daysLeft <= 14}
      body={hero ? <span className="d1-hero-body"><span className="d1-hero-numeral-row"><span className="d1-hero-numeral">{d.daysLeft}</span><span className="d1-hero-days">days left</span></span><span className="d1-hero-line">Closing {d.dateLabel}.</span><span className="d1-hero-line">{d.whoFor}.</span></span>
        : <>{d.whoFor}. Closes {d.dateLabel}.</>}
      status={d.status} statusCls={statusClass(d.status)}
      source={<>Source {d.sourceId} · <span className="d1-mono">{d.firstVerifiedDate ? `First verified ${fmtDate(d.firstVerifiedDate)}` : checkedLine(d.checkedDate)}</span>{d.fillsEarlyFlag ? ` · ${d.fillsEarlyFlag}` : ''} · {d.verificationStatus}</>}
      proof={<>{d.note ? <p>{d.note}</p> : null}{d.nextWindowOrContact ? <p>{d.nextWindowOrContact}</p> : null}<p>Class: {d.deadlineClass}.</p></>}
      expanded={isOpen(d.id)} onToggle={() => toggle(d.id)}
      actionLabel={d.status === 'Full' ? (d.nextWindowOrContact || d.action) : d.action}
      onAction={() => undefined} filledAction={hero && d.status !== 'Full'}
      shareId={d.id} onShare={share} />
  );

  const placeBlock = (p: PlaceItem) => (
    <Block key={p.id} id={`place-${p.id}`} type="Place" title={p.livedName} time={p.placeClass}
      body={<>{p.scopeLine ? <>{p.scopeLine}<br /></> : null}{p.address}</>}
      status={p.statusLine} statusCls={p.statusKind === 'honest-unknown' ? 'd1-status d1-status-filling' : 'd1-status'}
      source={<span className="d1-mono">{p.honesty.checkedDateLine}</span>}
      proof={<>{p.mentalModelDetails.map((d, i) => <p key={i}>{d.text} ({d.verificationStatus}. {d.basis})</p>)}</>}
      expanded={isOpen(`place-${p.id}`)} onToggle={() => toggle(`place-${p.id}`)}
      actionLabel="Open place sheet" onAction={() => openPlace(p.id)} shareId={`place-${p.id}`} onShare={share} />
  );

  /* ---------- surfaces ---------- */
  const renderToday = () => (
    <div className="d1-today-grid">
      <div className="d1-today-rail">
        <div className="d1-block d1-masthead">
          <p className="d1-masthead-date d1-display">Monday, November 30</p>
          <p className="d1-source">{content.meta.assemblyStamp}</p>
          <p className="d1-scope-line">{content.meta.scopeLineToday}</p>
        </div>
        <Block id="today-weather" type="Day" title="Weather that changes plans"
          body={content.today.weather.line}
          source={<SourceLine name={`Source ${content.today.weather.sourceId}`} iso={content.today.weather.checkedDate} extra={content.today.weather.verificationStatus} />}
          proof={<p>{content.today.weather.basis}</p>} expanded={isOpen('today-weather')} onToggle={() => toggle('today-weather')} shareId="today-weather" onShare={share} />
        <Block id="today-disrupt" type="Day" title="Disruptions"
          body={<>{content.today.disruptionGroup[0].text}<br /><br />Road work: we could not check this today. No road work feed is published for Dunwoody.</>}
          status="Not checked" source={<SourceLine name="DeKalb County and City sources" iso="2026-11-28" extra="evidenced" />}
          proof={<p>{content.today.disruptionGroup[1].text} {content.today.disruptionGroup[1].action}</p>}
          expanded={isOpen('today-disrupt')} onToggle={() => toggle('today-disrupt')} shareId="today-disrupt" onShare={share} />
        <div className="d1-block">
          <label className="d1-field-label" htmlFor="d1-today-ask">Ask Dunwoody</label>
          <div className="d1-field-row">
            <input id="d1-today-ask" className="d1-input" placeholder="Ask a sourced question" onFocus={() => nav('ask')} readOnly />
            <button type="button" className="d1-submit" onClick={() => nav('ask')}>Ask</button>
          </div>
          <button type="button" className="d1-action-text" onClick={() => { setTodayRefreshing(true); window.setTimeout(() => setTodayRefreshing(false), 700); }}>Refresh this edition</button>
        </div>
      </div>
      <div className="d1-today-main">
        {todayRefreshing ? <><div className="d1-skeleton" aria-label="Loading blocks" /><div className="d1-skeleton" aria-label="Loading blocks" /></> : null}
        {content.today.shortlist.map((e) => eventBlock(e, 'today'))}
        <Block id="today-notyet" type="Event" title="Brook Run Holiday Lights"
          body={content.today.notYetLine.text} status={content.today.notYetLine.opensLabel}
          source={<SourceLine name={`Source ${content.today.notYetLine.sourceId}`} iso={content.today.notYetLine.checkedDate} extra={content.today.notYetLine.verificationStatus} />}
          proof={<p>{content.today.notYetLine.opensLabel}</p>} expanded={isOpen('today-notyet')} onToggle={() => toggle('today-notyet')}
          actionLabel="See it in the Week" onAction={() => nav('week')} shareId="today-notyet" onShare={share} />
        <Block id="today-deadline" type="Deadline" title="DCSD School Choice" time="11 days left"
          body={content.today.deadlineWarningLine.text} status="Open" statusCls={statusClass('Open')}
          source={<SourceLine name={`Source ${content.today.deadlineWarningLine.sourceId}`} iso={content.today.deadlineWarningLine.checkedDate} extra="verified" />}
          proof={<p>Closes Friday, Dec 11, 2026. See Deadlines for the full basis and the Register action.</p>}
          expanded={isOpen('today-deadline')} onToggle={() => toggle('today-deadline')}
          actionLabel="Open Deadlines" onAction={() => nav('deadlines')} shareId="today-deadline" onShare={share} />
        <div className="d1-band">
          <p className="d1-band-head"><span>Full day</span><span className="d1-mono">{checkedLine('2026-11-28')}</span></p>
          {content.today.fullDayList.map((e) => eventBlock(e, 'today-full'))}
        </div>
        <div className="d1-band">
          <p className="d1-band-head"><span>Tomorrow, Dec 1</span></p>
          {content.today.tomorrowPreview.map((e) => eventBlock(e, 'today-tomorrow'))}
        </div>
        <p className="d1-scope-line">That is the whole edition. You are caught up.</p>
      </div>
    </div>
  );

  const renderMap = () => {
    const classes = ['All', ...Array.from(new Set(content.mapPlaces.map((p) => p.placeClass)))];
    const visible = mapClass === 'All' ? content.mapPlaces : content.mapPlaces.filter((p) => p.placeClass === mapClass);
    return (
      <div>
        <div className="d1-surface-head d1-map-head">
          <h2 className="d1-surface-title">Map</h2>
          <p className="d1-scope-line">Mill Glen to Brook Run, 9 places, checked Nov 28, 2026</p>
        </div>
        <div className="d1-map-layout">
          <div className="d1-map-controls">
            <div className="d1-chip-row">
              {classes.map((c) => <button key={c} type="button" className="d1-chip" aria-pressed={mapClass === c} onClick={() => setMapClass(c)}>{c}{mapClass === c && c !== 'All' ? <span className="d1-chip-x" aria-hidden="true">×</span> : null}</button>)}
              <button type="button" className="d1-chip" aria-pressed={mapMode === 'list'} onClick={() => setMapMode(mapMode === 'map' ? 'list' : 'map')}>{mapMode === 'map' ? 'List' : 'Map'}</button>
            </div>
          </div>
          {mapMode === 'list' ? (
            <div className="d1-map-listarea d1-stack">
              {visible.length === 0 ? <div className="d1-block"><p className="d1-block-title">Nothing in this layer</p><p className="d1-block-body">No places in this class in the Mill Glen to Brook Run slice. Nearest populated band: Parks and nature.</p></div> : visible.map(placeBlock)}
            </div>
          ) : null}
          {mapMode === 'map' ? (
            <div className="d1-map-canvas" role="img" aria-label="Schematic map of the Mill Glen to Brook Run slice with nine place pins">
              <div className="d1-map-water" /><div className="d1-map-canopy" /><div className="d1-map-canopy2" /><div className="d1-map-road" /><div className="d1-map-road2" />
              <span className="d1-map-arealabel" style={{ left: '8%', top: '8%' }}>Mill Glen</span>
              <span className="d1-map-arealabel" style={{ right: '8%', bottom: '10%' }}>Brook Run</span>
              {visible.map((p) => {
                const hint = p.schematicHint || { x: 52, y: 52 };
                const shape = p.placeClass === 'Parks & nature' ? 'd1-pin-circle' : p.placeClass === 'Faith & worship' ? 'd1-pin-diamond' : p.placeClass === 'Clubs' ? 'd1-pin-triangle' : 'd1-pin-square';
                return (
                  <button key={p.id} type="button" className={`d1-pin${placeId === p.id ? ' d1-pin-selected' : ''}`} style={{ left: `${hint.x}%`, top: `${hint.y}%` }} onClick={() => setPlaceId(p.id)} aria-label={`Open ${p.livedName}`}>
                    <span className={`d1-pin-dot ${shape}${p.honesty.freshnessState === 'overdue' ? ' d1-pin-ring' : ''}`} />
                    <span className={`d1-pin-labelwrap ${LABEL_POS[p.id] || 'd1-lbl-below'}`}>
                      <span className="d1-pin-label">{p.livedName}</span>
                      {p.honesty.freshnessState === 'overdue' ? <span className="d1-pin-aging">{p.honesty.checkedDateLine}</span> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="d1-map-search">
            <label className="d1-field-label" htmlFor="d1-map-search">Search places, or ask</label>
            <div className="d1-field-row">
              <input id="d1-map-search" className="d1-input" placeholder="Place name" onFocus={() => setMapMode('list')} />
              <button type="button" className="d1-submit" onClick={() => nav('ask')}>Ask</button>
            </div>
          </div>
        </div>
        {selectedPlace ? renderSheet(selectedPlace) : null}
      </div>
    );
  };

  const renderSheet = (p: PlaceItem) => (
    <div className="d1-sheet-overlay" role="dialog" aria-modal="true" aria-label={p.livedName} onClick={() => setPlaceId(null)}>
      <div className="d1-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="d1-grab" aria-hidden="true" />
        <div className="d1-sheet-scroll">
          <div className="d1-sheet-head">
            <div>
              <h3 className="d1-block-title d1-block-title-promoted" style={{ margin: 0 }}>{p.livedName}</h3>
              {p.scopeLine ? <p className="d1-block-body" style={{ margin: '8px 0 0' }}>{p.scopeLine}</p> : null}
              <p className="d1-block-body" style={{ margin: '8px 0 0' }}>{p.officialName}. {p.address}</p>
            </div>
            <button type="button" className="d1-sheet-close" onClick={() => setPlaceId(null)} autoFocus>Close</button>
          </div>
          <p className={p.statusKind === 'honest-unknown' ? 'd1-status d1-status-filling' : 'd1-status'} style={{ fontSize: 16 }}>{p.statusLine}</p>
          {p.mentalModelDetails.length > 0 ? (
            <div className="d1-subblock"><h4>Detail</h4>{p.mentalModelDetails.map((d, i) => (
              <div key={i} style={i > 0 ? { marginTop: 10 } : undefined}><p>{d.text}</p><p style={{ marginTop: 8 }}>{d.verificationStatus}. {d.basis}</p></div>
            ))}</div>
          ) : null}
          {p.interiorCollapsed ? (
            <div className="d1-collapsed-bar">Inside details not shown. They have not been rechecked since Sep 12.</div>
          ) : p.interiorZones.length > 0 ? (
            <div className="d1-stack">{p.interiorZones.map((z) => <div key={z.label} className="d1-subblock"><h4>{z.label}</h4><p>{z.detail}</p></div>)}</div>
          ) : null}
          {p.standingTable ? (
            <div className="d1-subblock"><h4>Standing facts</h4>
              <table className="d1-table"><tbody>{p.standingTable.map((r) => <tr key={r.label}><td>{r.label}</td><td>{r.value}</td></tr>)}</tbody></table>
              {p.standingTableNote ? <p style={{ marginTop: 8 }}>{p.standingTableNote}</p> : null}
            </div>
          ) : null}
          {p.gapField ? <div className="d1-subblock"><h4>{p.gapField.label}</h4><p>{p.gapField.gapText}</p><p style={{ marginTop: 8 }}>{p.gapField.contactText}</p></div> : null}
          {p.id === 'dunwoody-nature-center' ? <div className="d1-subblock"><h4>Programs today</h4><p>The Nature Center has not posted todays programs for Monday, Nov 30. Grounds are open sunrise to sunset, and the number is 770-394-3322.</p></div> : null}
          <p className="d1-source"><span className="d1-mono">{p.honesty.checkedDateLine}</span> · {p.honesty.cadenceClass} · {p.honesty.verificationStatus}</p>
          <p className="d1-scope-line">Something wrong here? Fix this: note the checked date above when you report it.</p>
        </div>
        <div className="d1-sheet-actionbar">
          {p.phone ? <a className="d1-btn-primary" href={`tel:${p.phone}`}>Call {p.phone}</a>
            : <button type="button" className="d1-btn-primary" onClick={() => nav('week')}>See this place in the Week</button>}
        </div>
      </div>
    </div>
  );

  const jumpToDay = (date: string) => { const el = dayRefs.current[date] || document.getElementById(date); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  const renderWeek = () => (
    <div>
      <div className="d1-surface-head">
        <h2 className="d1-surface-title">{content.week.rangeLabel}</h2>
        <p className="d1-source">Week list · <span className="d1-mono">{checkedLine(content.week.checkedDate)}</span></p>
        <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="d1-chip" aria-pressed="true">Household filter on</span>
          <button type="button" className="d1-chip" onClick={() => nav('friday')}>Friday edition ›</button>
          <button type="button" className="d1-chip" disabled title="No events in this set carry this value">Drive time (0)</button>
        </div>
      </div>
      <div className="d1-week-grid">
        <div className="d1-week-rail">
          <div className="d1-dayjump">
            {content.week.days.map((d) => <button key={d.date} type="button" className="d1-chip" aria-pressed={d.date === '2026-11-30'} onClick={() => jumpToDay(d.date)}>{d.dayLabel.split(',')[0].slice(0, 3)}</button>)}
          </div>
        </div>
        <div className="d1-stack">
          <button type="button" className="d1-deadline-strip" onClick={() => nav('deadlines')}>
            <span className="d1-strip-main">School Choice · closes Fri, Dec 11</span>
            <span className="d1-strip-days">11 days left <span aria-hidden="true">›</span></span>
          </button>
          {content.week.days.map((day) => {
            const events = day.eventIds.map((id) => eventById.get(id)).filter(Boolean) as EventItem[];
            const nothing = day.nothingId ? content.week.dayNothings.find((n) => n.id === day.nothingId) : null;
            return (
              <section key={day.date} className="d1-band d1-daygroup" ref={(el) => { dayRefs.current[day.date] = el; }}>
                <p className="d1-band-head"><span>{day.dayLabel}</span><span className="d1-mono">{events.length} events</span></p>
                {events.map((e) => eventBlock(e, 'week'))}
                {nothing ? (
                  <Block id={nothing.id} type="Day" title={nothing.dayLabel} body={<>{nothing.text}{nothing.nextOccurrence ? <><br />{nothing.nextOccurrence}</> : null}</>}
                    status={checkedLine(nothing.checkedDate)} source={<SourceLine name="Core sources" iso={nothing.checkedDate} />}
                    proof={<p>{nothing.text}</p>} expanded={isOpen(nothing.id)} onToggle={() => toggle(nothing.id)}
                    actionLabel={nothing.action ? 'Open place' : undefined} onAction={nothing.action ? () => openPlace('dunwoody-library') : undefined} />
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderFriday = () => {
    const keep = (e: EventItem) => fridayFilter === 'Household' ? true : fridayFilter === 'All ages' ? e.ageFit === 'All ages' : true;
    return (
      <div className="d1-friday-wrap">
        <p className="d1-friday-headline d1-display">{content.fridayEdition.headline}</p>
        <p className="d1-source" style={{ margin: '8px 0 24px' }}>{content.fridayEdition.assembledAtLabel} Assembled Fri evening.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {['Household', 'All ages', 'Widen: include every listing'].map((f) => <button key={f} type="button" className="d1-chip" aria-pressed={fridayFilter === f} onClick={() => setFridayFilter(f)}>{f}</button>)}
          <button type="button" className="d1-chip" onClick={() => nav('week')}>Back to the Week ›</button>
        </div>
        <div className="d1-stack">
          <p className="d1-band-head"><span>Saturday, Dec 5</span></p>
          {content.fridayEdition.saturday.filter(keep).map((e) => eventBlock(e, 'fri'))}
          <p className="d1-scope-line">One full event left out. {content.fridayEdition.excludedForFit[0].name}: {content.fridayEdition.excludedForFit[0].reason}</p>
          <p className="d1-band-head" style={{ marginTop: 16 }}><span>Sunday, Dec 6</span></p>
          {content.fridayEdition.sunday.filter(keep).map((e) => eventBlock(e, 'fri'))}
          <Block id="fri-prep" type="Deadline" title="Plan ahead" body={content.fridayEdition.prepLine.text} status="Open" statusCls={statusClass('Open')}
            source={<SourceLine name={`Source ${content.fridayEdition.prepLine.sourceId}`} iso={content.fridayEdition.prepLine.checkedDate} extra="verified" />}
            proof={<p>Closes Friday, Dec 11, 2026.</p>} expanded={isOpen('fri-prep')} onToggle={() => toggle('fri-prep')} actionLabel="Open Deadlines" onAction={() => nav('deadlines')} />
          <Block id="fri-weather" type="Day" title="If weather turns" body={content.fridayEdition.weatherFallbackLine.text}
            source={<SourceLine name={`Source ${content.fridayEdition.weatherFallbackLine.sourceId}`} iso={content.fridayEdition.weatherFallbackLine.checkedDate} extra="evidenced" />}
            proof={<p>{content.fridayEdition.weatherFallbackLine.basis}</p>} expanded={isOpen('fri-weather')} onToggle={() => toggle('fri-weather')} />
        </div>
      </div>
    );
  };

  const renderDeadlines = () => {
    const counts = (s: string) => content.deadlines.items.filter((d) => d.status === s).length;
    const filters = ['All', 'Open', 'Full', 'Filling', 'Waitlist', 'Closed'];
    const list = content.deadlines.items.filter((d) => d.id !== heroDeadline.id && (deadlineFilter === 'All' || d.status === deadlineFilter));
    return (
      <div>
        <div className="d1-surface-head">
          <h2 className="d1-surface-title">Deadlines for your household, next 45 days</h2>
          <p className="d1-surface-sub">{content.deadlines.scopeLine}</p>
          <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {filters.map((f) => { const c = f === 'All' ? content.deadlines.items.length : counts(f); return <button key={f} type="button" className="d1-chip" aria-pressed={deadlineFilter === f} disabled={c === 0} onClick={() => setDeadlineFilter(f)}>{f} ({c})</button>; })}
          </div>
          <p className="d1-scope-line">Season cliff: the school admissions cluster lands in January and February: Marist, OLA, St. Jude, and Epstein, then St. Pius X aid on Mar 1, 2027.</p>
        </div>
        <div className="d1-deadlines-grid">
          <div className="d1-deadlines-hero">{deadlineBlock(heroDeadline, true)}</div>
          <div className="d1-stack">
            {deadlineFilter !== 'All' && deadlineFilter !== heroDeadline.status ? null : null}
            {list.length === 0 ? <div className="d1-block"><p className="d1-block-title">Nothing with this status</p><p className="d1-block-body">No deadline in the current list carries this status. The nearest deadlines are shown under All.</p></div> : list.map((d) => deadlineBlock(d))}
            <div className="d1-block">
              <label className="d1-field-label" htmlFor="d1-dl-ask">Ask about a deadline</label>
              <div className="d1-field-row"><input id="d1-dl-ask" className="d1-input" placeholder="Ask a sourced question" onFocus={() => nav('ask')} readOnly /><button type="button" className="d1-submit" onClick={() => nav('ask')}>Ask</button></div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const changeBlock = (c: ChangeEntry) => (
    <Block key={c.id} id={c.id} type="Change" title={c.name} time={c.eventDateLabel}
      body={<>{c.area}. {c.eventDateLabel}. {c.firstSeenLabel || ''}</>}
      status={c.state} statusCls={c.state === 'Closed' ? 'd1-status d1-status-closed' : c.state === 'Coming' ? 'd1-status d1-status-waitlist' : 'd1-status'}
      source={<>Source {c.sourceId} · <span className="d1-mono">{checkedLine(c.verifiedDate)}</span> · {c.verificationStatus}</>}
      proof={<><p>{c.basisLine}</p>{c.latenessLine ? <p>{c.latenessLine}</p> : null}</>}
      expanded={isOpen(c.id)} onToggle={() => toggle(c.id)}
      actionLabel="See the place on the Map" onAction={() => nav('map')} shareId={c.id} onShare={share}
      extra={c.correctionNote ? <div className="d1-correction"><p className="d1-proof-label">Correction, Nov 28, 2026</p><p className="d1-block-body" style={{ marginTop: 8 }}>{c.correctionNote.text}</p></div> : undefined} />
  );

  const renderChanges = () => (
    <div className="d1-changes-wrap">
      <div className="d1-surface-head">
        <h2 className="d1-surface-title">Changes Record</h2>
        <p className="d1-surface-sub">Checked weekly. Last checked Nov 28, 2026. Coverage: openings, closings, and corrections in the monitored Dunwoody sources. The full coverage statement expands from any block proof.</p>
      </div>
      <div className="d1-stack">
        {changeBlock(content.changes[0])}
        {content.changes.slice(1, 3).map(changeBlock)}
        <p className="d1-group-line"><span>Coming, 1</span><span>Nearest: JETSET Pilates, January 2027, no day projected</span></p>
        {changeBlock(content.changes[3])}
        <p className="d1-group-line"><span>Closed, 1</span><span>Wasabi House, closed Jun 14, 2026</span></p>
        {changeBlock(content.changes[4])}
        <div className="d1-block">
          <p className="d1-block-title">Tip us</p>
          <p className="d1-block-body">Seen an opening or a closing we have not verified? Send the tip. Tips enter an unverified queue, never the record.</p>
          <div className="d1-block-foot"><button type="button" className="d1-action-text" onClick={() => nav('ask')}>Send a tip through Ask <span aria-hidden="true">›</span></button></div>
        </div>
      </div>
    </div>
  );

  const renderGuides = () => (
    <div>
      <div className="d1-surface-head"><h2 className="d1-surface-title">Guides</h2><p className="d1-surface-sub">{content.guides.v1SetNote}</p></div>
      <div className="d1-stack">
        <div className="d1-guides-featured">
          <Block id="guide-featured" type="Guide" title={content.guides.featuredGuide.title} promoted
            body={content.guides.featuredGuide.whoFor} status={`${content.guides.featuredGuide.steps.length} steps`}
            source={<span className="d1-mono">{content.guides.featuredGuide.checkedDateLine}</span>}
            proof={<p>{content.guides.featuredGuide.outcomeLine}</p>} expanded={isOpen('guide-featured')} onToggle={() => toggle('guide-featured')}
            actionLabel="Open the guide" onAction={() => nav('guide')} shareId="guide-featured" onShare={share} />
        </div>
        {content.guides.indexGroups.map((g) => (
          <div key={g.group} className="d1-band">
            <p className="d1-band-head"><span>{g.group}</span></p>
            <div className="d1-guides-grid">
              {g.guides.map((gd) => (
                <Block key={gd.id} id={gd.id} type="Guide" title={gd.title} body={gd.whoFor}
                  status={gd.stepCount ? `${gd.stepCount} steps` : gd.depth}
                  source={<span className="d1-mono">{checkedLine(gd.checkedDate)}</span>}
                  proof={<p>{gd.depth}</p>} expanded={isOpen(gd.id)} onToggle={() => toggle(gd.id)}
                  actionLabel={gd.id === 'guide-new-resident-index' ? 'Open the guide' : undefined}
                  onAction={gd.id === 'guide-new-resident-index' ? () => nav('guide') : undefined} />
              ))}
            </div>
          </div>
        ))}
        <div className="d1-block"><label className="d1-field-label" htmlFor="d1-g-ask">Ask Dunwoody</label><div className="d1-field-row"><input id="d1-g-ask" className="d1-input" placeholder="Ask a sourced question" onFocus={() => nav('ask')} readOnly /><button type="button" className="d1-submit" onClick={() => nav('ask')}>Ask</button></div></div>
      </div>
    </div>
  );

  const renderGuide = () => {
    const g = content.guides.featuredGuide;
    const allDone = doneSteps.size === g.steps.length;
    const nextStep = g.steps.find((s) => !doneSteps.has(s.order));
    return (
      <div>
        <div className="d1-surface-head">
          <h2 className="d1-surface-title d1-display" style={{ fontSize: 33, lineHeight: '36px' }}>{g.title}</h2>
          <p className="d1-surface-sub">{g.whoFor}</p>
          <p className="d1-source"><span className="d1-mono">{g.checkedDateLine}</span></p>
          <p className="d1-block-body" style={{ marginTop: 8 }}>{g.outcomeLine}</p>
        </div>
        <div className="d1-guide-grid">
          <div className="d1-guide-rail">
            {g.steps.map((s) => <button key={s.order} type="button" className="d1-guide-step" aria-pressed={doneSteps.has(s.order)} onClick={() => jumpToDay(`step-${s.order}`)}>{doneSteps.has(s.order) ? 'Done: ' : ''}{s.order}. {s.title}</button>)}
            <button type="button" className="d1-guide-step" onClick={() => nav('guides')}>All guides ›</button>
          </div>
          <div className="d1-stack">
            {allDone ? <div className="d1-block d1-block-settled"><p className="d1-block-title">You are set up</p><p className="d1-block-body">Every step in this guide is checked off. Today is your morning edition from here.</p><div className="d1-block-foot"><button type="button" className="d1-action-text" onClick={() => nav('today')}>Open Today <span aria-hidden="true">›</span></button></div></div> : null}
            {g.steps.map((s) => {
              const done = doneSteps.has(s.order);
              const isNext = nextStep && s.order === nextStep.order;
              return (
                <div key={s.order} id={`step-${s.order}`} className="d1-daygroup">
                  <Block id={`step-block-${s.order}`} type="Guide Step" title={`${s.order}. ${s.title}`} promoted={!!isNext} settled={done}
                    bodyLarge body={s.answer} status={done ? 'Done' : isNext ? 'Your next step' : 'Not started'}
                    statusCls={done ? 'd1-status d1-status-open' : 'd1-status'}
                    source={<SourceLine name={`Source ${s.sourceId}`} iso={s.checkedDate} extra={s.verificationStatus} />}
                    proof={<p>{s.action}</p>} expanded={isOpen(`step-block-${s.order}`)} onToggle={() => toggle(`step-block-${s.order}`)}
                    extra={<div className="d1-block-foot"><button type="button" className="d1-step-check" aria-pressed={done} onClick={() => setDoneSteps((prev) => { const n = new Set(prev); if (n.has(s.order)) n.delete(s.order); else n.add(s.order); return n; })}>{done ? 'Checked off' : 'Check off this step'}</button>
                      {s.order === 5 ? <button type="button" className="d1-action-text" onClick={() => nav('deadlines')}>Open Deadlines <span aria-hidden="true">›</span></button> : null}
                      {s.order === 6 ? <button type="button" className="d1-action-text" onClick={() => nav('map')}>Open the Map <span aria-hidden="true">›</span></button> : null}
                      {s.order === 3 ? <button type="button" className="d1-action-text" onClick={() => openPlace('dunwoody-library')}>Open the Library place <span aria-hidden="true">›</span></button> : null}
                    </div>} />
                </div>
              );
            })}
            <Block id="guide-deadline" type="Deadline" title="DCSD School Choice" time="11 days left" body="One deadline line for this guide: School Choice applications close Friday, Dec 11." status="Open" statusCls={statusClass('Open')}
              source={<SourceLine name="Source DUN-SRC-401" iso="2026-11-28" extra="verified" />} proof={<p>Open enrollment ran Oct 1 to Dec 11, 2026.</p>}
              expanded={isOpen('guide-deadline')} onToggle={() => toggle('guide-deadline')} actionLabel="Open Deadlines" onAction={() => nav('deadlines')} />
          </div>
        </div>
      </div>
    );
  };

  const submitAsk = () => {
    const q = askQuery.toLowerCase();
    if (q.includes('tree')) openAnswer('ask-tree-removal');
    else if (q.includes('fence')) openAnswer('ask-fence-partial');
    else if (q.includes('daycare') || q.includes('waitlist') || q.includes('childcare')) openAnswer('ask-daycare-waitlist');
    else setAskMiss(true);
  };

  const renderAsk = () => (
    <div className="d1-ask-wrap">
      <div className="d1-surface-head"><h2 className="d1-surface-title">Ask</h2>
        <p className="d1-surface-sub">Answers from Dunwoody verified sources only. Every answer shows its source.</p></div>
      <div className="d1-block">
        <label className="d1-field-label" htmlFor="d1-ask-field">Your question</label>
        <div className="d1-field-row">
          <input id="d1-ask-field" className="d1-input" value={askQuery} onChange={(e) => setAskQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submitAsk(); }} placeholder="Type a question" />
          <button type="button" className="d1-submit" onClick={submitAsk}>Ask</button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {content.ask.map((a) => <button key={a.id} type="button" className="d1-chip" onClick={() => openAnswer(a.id)}>{a.question}</button>)}
        </div>
      </div>
      {askMiss ? <div className="d1-block" style={{ marginTop: 16 }}><p className="d1-block-type">Answer</p><p className="d1-block-title">We could not source that in this set</p><p className="d1-block-body">No sourced answer in the current corpus covers that question. That is a gap, stated plainly, not an error. The top questions above are the sourced answers available now.</p><p className="d1-status">Not checked</p></div> : null}
      <div className="d1-stack" style={{ marginTop: 24 }}>
        <p className="d1-band-head"><span>Recent and popular questions</span></p>
        {content.ask.map((a: AskAnswer) => (
          <Block key={a.id} id={`askrow-${a.id}`} type="Answer" title={a.question} body={a.plainAnswer}
            status={a.verificationLabel || a.answerType} source={a.receipt ? <span className="d1-mono">{checkedLine(a.receipt.checkedDate)}</span> : <span className="d1-mono">{checkedLine('2026-11-28')}</span>}
            proof={<p>{a.whatThisMeans || a.gapStatement || a.plainAnswer}</p>} expanded={isOpen(`askrow-${a.id}`)} onToggle={() => toggle(`askrow-${a.id}`)}
            actionLabel="Open the full answer" onAction={() => openAnswer(a.id)} />
        ))}
        <p className="d1-block-body">If we cannot source it, we will say so and tell you who can help.</p>
      </div>
    </div>
  );

  const renderAnswer = () => {
    const a = selectedAnswer;
    return (
      <div className="d1-ask-wrap">
        <button type="button" className="d1-action-text" onClick={() => nav('ask')}>‹ Back to Ask</button>
        <article className="d1-block d1-block-hero" style={{ marginTop: 8 }}>
          <p className="d1-block-type">Answer</p>
          <h2 className="d1-block-title" style={{ margin: '8px 0' }}>{a.question}</h2>
          <p className="d1-block-body-large">{a.plainAnswer}</p>
          {a.whatThisMeans ? <p className="d1-block-body-large" style={{ marginTop: 16 }}>{a.whatThisMeans}</p> : null}
          {a.gapStatement ? <p className="d1-block-body" style={{ marginTop: 16 }}>{a.gapStatement}</p> : null}
          {a.receipt ? (
            <div style={{ marginTop: 16 }}>
              <button type="button" className="d1-action-text" aria-expanded={receiptOpen} onClick={() => setReceiptOpen(!receiptOpen)}>See the source: {a.receipt.sourceName}, {checkedLine(a.receipt.checkedDate)} {receiptOpen ? '‹' : '›'}</button>
              {receiptOpen ? (
                <div className="d1-receipt">
                  <p><strong>Source:</strong> {a.receipt.sourceName}</p>
                  <p><strong>Owner:</strong> {a.receipt.owner}</p>
                  <p><strong>Section:</strong> {a.receipt.exactSection}</p>
                  <p><strong>Checked:</strong> <span className="d1-mono">{fmtDate(a.receipt.checkedDate)}</span></p>
                  <p>{a.receipt.passageSummary}</p>
                  {a.receipt.officialLink ? <a href={a.receipt.officialLink} target="_blank" rel="noreferrer">Official source page</a> : null}
                </div>
              ) : null}
            </div>
          ) : null}
          <p className="d1-source" style={{ marginTop: 16 }}><span className="d1-mono">{checkedLine(a.receipt ? a.receipt.checkedDate : '2026-11-28')}</span>{a.verificationLabel ? ` · ${a.verificationLabel}` : ''}</p>
          {a.directContact ? <p className="d1-block-body" style={{ marginTop: 8 }}>{a.directContact}</p> : null}
          {a.nearestSourceableFact ? <p className="d1-block-body" style={{ marginTop: 8 }}>{a.nearestSourceableFact}</p> : null}
          <div className="d1-block-foot" style={{ marginTop: 16 }}>
            {a.answerType === 'no-public-source'
              ? <button type="button" className="d1-action-text" onClick={() => nav('deadlines')}>Open Deadlines, the nearest sourceable fact <span aria-hidden="true">›</span></button>
              : <button type="button" className="d1-action-text" onClick={() => share(a.id)}>Share this answer block <span aria-hidden="true">›</span></button>}
            <button type="button" className="d1-share-btn" onClick={() => share(a.id)}>Share block</button>
          </div>
          <div className="d1-thumb-row" style={{ marginTop: 16 }} aria-label="Was this answer helpful">
            <button type="button" className="d1-thumb" aria-pressed={thumb === 'up'} onClick={() => setThumb('up')}>Helpful</button>
            <button type="button" className="d1-thumb" aria-pressed={thumb === 'down'} onClick={() => setThumb('down')}>Not helpful</button>
            {thumb ? <span className="d1-status" style={{ alignSelf: 'center' }}>Recorded. Thank you.</span> : null}
          </div>
        </article>
      </div>
    );
  };

  const navItems: { key: string; label: string }[] = [
    { key: 'today', label: 'Today' }, { key: 'map', label: 'Map' },
    { key: 'week', label: 'Week' }, { key: 'deadlines', label: 'Deadlines' },
  ];
  const currentNav = surface === 'friday' ? 'week' : surface === 'guide' || surface === 'guides' ? '' : surface === 'answer' || surface === 'ask' ? '' : surface;

  return (
    <div className={`d1-root${surface === 'map' ? ' d1-on-map' : ''}`}>
      <header className="d1-topbar">
        <button type="button" className="d1-wordmark" onClick={() => go('/')}>Dunwoody <small>The Block</small></button>
        <span className="d1-share-note" role="status">{sharedNote}</span>
      </header>
      <nav className="d1-subnav" aria-label="More surfaces">
        {[{ k: 'changes', l: 'Changes Record' }, { k: 'guides', l: 'Guides' }, { k: 'ask', l: 'Ask' }, { k: 'friday', l: 'Friday edition' }].map((x) => (
          <button key={x.k} type="button" className="d1-chip" aria-pressed={surface === x.k || (x.k === 'guides' && surface === 'guide') || (x.k === 'ask' && surface === 'answer')} onClick={() => nav(x.k)}>{x.l}</button>
        ))}
      </nav>
      <main className="d1-main">
        {surface === 'today' ? renderToday() : null}
        {surface === 'map' ? renderMap() : null}
        {surface === 'week' ? renderWeek() : null}
        {surface === 'friday' ? renderFriday() : null}
        {surface === 'deadlines' ? renderDeadlines() : null}
        {surface === 'changes' ? renderChanges() : null}
        {surface === 'guides' ? renderGuides() : null}
        {surface === 'guide' ? renderGuide() : null}
        {surface === 'ask' ? renderAsk() : null}
        {surface === 'answer' ? renderAnswer() : null}
      </main>
      <nav className="d1-bottomnav" aria-label="Primary">
        {navItems.map((n) => (
          <button key={n.key} type="button" className="d1-nav-item" aria-current={currentNav === n.key ? 'page' : undefined} onClick={() => nav(n.key)}>
            <span className="d1-nav-label">{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
