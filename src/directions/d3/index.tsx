import { useEffect, useMemo, useState } from 'react';
import { content } from '../../data/content';
import type { EventItem, PlaceItem, AskAnswer } from '../../data/content';
import { go, initialSurface, initialParam } from '../../lib/nav';
import './d3.css';

const KEYS = ['today','map','week','friday','deadlines','changes','guides','guide','ask','answer'];

function fmtChecked(iso: string): string {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const p = iso.split('-');
  if (p.length < 3) return iso;
  return `Checked ${months[Number(p[1]) - 1]} ${Number(p[2])}, ${p[0]}`;
}
function fmtPlain(iso: string): string {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const p = iso.split('-');
  if (p.length < 3) return iso;
  return `${months[Number(p[1]) - 1]} ${Number(p[2])}, ${p[0]}`;
}
/* Schematic label placement: labels sit beside or above/below the dot so
   clustered pins (Brook Run, City Hall and Spruill) never cover each other. */
const PIN_LABEL_POS: Record<string, string> = {
  'mill-glen-club': 'd3-lbl-r',
  'dunwoody-nature-center': 'd3-lbl-l',
  'st-jude-the-apostle': 'd3-lbl-r',
  'dunwoody-library': 'd3-lbl-l-up',
  'city-hall': 'd3-lbl-l',
  'spruill-gallery': 'd3-lbl-l-down',
  'dha-farmers-market-site': 'd3-lbl-above-end',
  'brook-run-park': 'd3-lbl-below-end',
};
function statusPill(s: string) {
  const cls = s === 'Full' || s === 'Closed' ? 'd3-pill-full' : s === 'Filling' ? 'd3-pill-filling' : s === 'Open' ? 'd3-pill-open' : 'd3-pill-plain';
  return <span className={`d3-pill ${cls}`}>{s}</span>;
}

/* Claim and receipt pair: tap expands proof in place, never navigates. */
function EventRow({ ev, expanded, onToggle }: { ev: EventItem; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="d3-pair">
      <button type="button" className="d3-pairbtn" onClick={onToggle} aria-expanded={expanded}>
        <span className="d3-rowhead">
          <span>
            <span className="d3-mono">{ev.time ?? 'No time published'}</span>{' '}
            <span className="d3-rowtitle">{ev.name}</span>
            <span className="d3-sub">, {ev.place}</span>
            {ev.ageFit ? <span className="d3-sub">. {ev.ageFit}</span> : null}
          </span>
          {ev.registrationStatus === 'Full' ? statusPill('Full') : <span className="d3-sub">{ev.registrationStatus}</span>}
        </span>
        <span className="d3-receipt-line">Source <span className="d3-mono">{ev.sourceId}</span>. <span className="d3-mono">{fmtChecked(ev.checkedDate)}</span>. {ev.verificationStatus === 'verified' ? 'Verified.' : 'Evidenced.'}</span>
      </button>
      {expanded ? (
        <div className="d3-expand">
          {ev.note ?? 'No further note in the source read.'}
          <div className="d3-receipt-line">Registration: {ev.registrationStatus}. Tap the row again to close this receipt.</div>
        </div>
      ) : null}
    </div>
  );
}

export default function Direction3() {
  const [surface, setSurface] = useState<string>(() => initialSurface(KEYS, 'today'));
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [placeId, setPlaceId] = useState<string | null>(() => initialParam('place'));
  /* Sheets close with Esc (gate protocol A1). */
  useEffect(() => {
    if (!placeId) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setPlaceId(null); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [placeId]);
  const [askId, setAskId] = useState<string>(() => initialParam('ask') ?? 'ask-tree-removal');
  const [mapList, setMapList] = useState(false);
  const [weekWide, setWeekWide] = useState(false);
  const [deadFilter, setDeadFilter] = useState('all');
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [openStep, setOpenStep] = useState<number>(1);
  const [passageOpen, setPassageOpen] = useState(false);
  const [thumb, setThumb] = useState<string | null>(null);
  const [askText, setAskText] = useState('');
  const [askMiss, setAskMiss] = useState(false);

  const toggle = (id: string) => setExpanded(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const nav = (s: string) => { setSurface(s); window.scrollTo(0, 0); };
  const openAnswer = (id: string) => { setAskId(id); setPassageOpen(false); setThumb(null); nav('answer'); };
  const openPlace = (id: string) => { setPlaceId(id); nav('map'); };

  const place: PlaceItem | null = useMemo(() => content.mapPlaces.find(p => p.id === placeId) ?? null, [placeId]);
  const answer: AskAnswer = content.ask.find(a => a.id === askId) ?? content.ask[0];
  const hero = content.deadlines.items.find(d => d.id === content.deadlines.heroId) ?? content.deadlines.items[0];
  const eventById = useMemo(() => { const m = new Map<string, EventItem>(); content.week.events.forEach(e => m.set(e.id, e)); return m; }, []);

  const submitAsk = () => {
    const t = askText.toLowerCase();
    if (t.includes('tree')) openAnswer('ask-tree-removal');
    else if (t.includes('fence')) openAnswer('ask-fence-partial');
    else if (t.includes('daycare') || t.includes('waitlist') || t.includes('wait list')) openAnswer('ask-daycare-waitlist');
    else setAskMiss(true);
  };

  const navItems: [string, string][] = [['today','Today'],['map','Map'],['week','Week'],['deadlines','Deadlines'],['changes','Changes'],['guides','Guides'],['ask','Ask']];

  return (
    <div className="d3-root">
      <header className="d3-topbar">
        <button type="button" className="d3-wordmark" onClick={() => go('/')}>
          <b>Dunwoody</b><span>The plain answer, with its receipt</span>
        </button>
        <nav className="d3-topnav" aria-label="Surfaces">
          {navItems.map(([k, label]) => (
            <button key={k} type="button" className={(surface === k || (k === 'guides' && surface === 'guide') || (k === 'ask' && surface === 'answer')) ? 'd3-on' : ''} onClick={() => nav(k)}>{label}</button>
          ))}
        </nav>
      </header>

      <main className="d3-main">
        {surface === 'today' && (
          <div className="d3-desktop-2col">
            <div>
              <div className="d3-masthead">
                <div className="d3-date">Monday, November 30</div>
                <div className="d3-stamp">Assembled Nov 30 from sources checked Nov 28.</div>
                <div className="d3-scope">{content.meta.scopeLineToday}</div>
              </div>
              <div className="d3-pair">
                <div className="d3-claim">{content.today.weather.line}</div>
                <div className="d3-receipt-line">Weather.com Dunwoody summary. <span className="d3-mono">{fmtChecked(content.today.weather.checkedDate)}</span>. Evidenced.</div>
                <button type="button" className="d3-linkbtn" onClick={() => toggle('weather')} aria-expanded={expanded.has('weather')}>How we know {expanded.has('weather') ? '(close)' : ''}</button>
                {expanded.has('weather') ? <div className="d3-expand">{content.today.weather.basis}</div> : null}
              </div>
              {content.today.disruptionGroup.map((d, i) => (
                <div className="d3-pair" key={d.sourceId + i}>
                  <div className="d3-claim">{d.text}</div>
                  <div className="d3-receipt-line">Source <span className="d3-mono">{d.sourceId}</span>. <span className="d3-mono">{fmtChecked(d.checkedDate)}</span>.</div>
                  {d.kind === 'couldnt-check' ? <div className="d3-claim" style={{ marginTop: 8 }}>{d.action}</div> : null}
                </div>
              ))}
              <div>
                {content.today.shortlist.map(ev => <EventRow key={ev.id} ev={ev} expanded={expanded.has(ev.id)} onToggle={() => toggle(ev.id)} />)}
                <div className="d3-pair">
                  <button type="button" className="d3-pairbtn" onClick={() => toggle('notyet')} aria-expanded={expanded.has('notyet')}>
                    <span className="d3-rowtitle">{content.today.notYetLine.text}</span>
                    <span className="d3-receipt-line">Source <span className="d3-mono">{content.today.notYetLine.sourceId}</span>. <span className="d3-mono">{fmtChecked(content.today.notYetLine.checkedDate)}</span>.</span>
                  </button>
                  {expanded.has('notyet') ? <div className="d3-expand">{content.today.notYetLine.opensLabel}</div> : null}
                </div>
              </div>
              <h2 className="d3-h">Full day</h2>
              {content.today.fullDayList.map(ev => <EventRow key={ev.id} ev={ev} expanded={expanded.has(ev.id)} onToggle={() => toggle(ev.id)} />)}
              <h2 className="d3-h">Tomorrow, Dec 1</h2>
              {content.today.tomorrowPreview.map(ev => <EventRow key={ev.id} ev={ev} expanded={expanded.has(ev.id)} onToggle={() => toggle(ev.id)} />)}
              <h2 className="d3-h">Ask</h2>
              <button type="button" className="d3-navrow" onClick={() => nav('ask')}><span>Ask a rule or a place</span><span className="d3-chev">›</span></button>
            </div>
            <aside>
              <div className="d3-receiptblock">
                <div className="d3-claim" style={{ fontWeight: 600 }}>{content.today.deadlineWarningLine.text}</div>
                <div className="d3-receipt-line">Source <span className="d3-mono">{content.today.deadlineWarningLine.sourceId}</span>. <span className="d3-mono">{fmtChecked(content.today.deadlineWarningLine.checkedDate)}</span>. Verified.</div>
                <button type="button" className="d3-linkbtn" onClick={() => nav('deadlines')}>Open Deadlines ›</button>
              </div>
              <div className="d3-receiptblock">
                <div className="d3-claim" style={{ fontWeight: 600 }}>This week</div>
                <div className="d3-receipt-line">{content.week.rangeLabel}. <span className="d3-mono">{fmtChecked(content.week.checkedDate)}</span>.</div>
                <button type="button" className="d3-linkbtn" onClick={() => nav('week')}>Open the Week ›</button>
                <button type="button" className="d3-linkbtn" onClick={() => nav('friday')}>Open the Friday edition ›</button>
              </div>
            </aside>
          </div>
        )}

        {surface === 'map' && (
          <div>
            <div className="d3-masthead">
              <div className="d3-date" style={{ fontSize: 24 }}>Map</div>
              <div className="d3-stamp">Mill Glen to Brook Run. {content.mapPlaces.length} places. Checked Nov 28.</div>
            </div>
            <div className="d3-chiprow">
              {['Parks & nature','Civic & library','Clubs','Arts & culture','Faith & worship'].map(c => <span key={c} className="d3-chip">{c}</span>)}
              <button type="button" className="d3-chip" onClick={() => setMapList(!mapList)}>{mapList ? 'Show map' : 'List'} ›</button>
            </div>
            <input className="d3-field" placeholder="Search a place or ask a rule" aria-label="Search a place or ask a rule" onFocus={() => nav('ask')} readOnly />
            <div className="d3-map-grid">
              {!mapList ? (
                <div className="d3-mapwrap" role="img" aria-label="Schematic map of the Mill Glen to Brook Run slice">
                  {content.mapPlaces.filter(p => p.schematicHint).map(p => (
                    <button key={p.id} type="button" aria-label={p.livedName} className={`d3-pin${p.honesty.freshnessState === 'overdue' ? ' d3-due' : ''}`} style={{ left: `${p.schematicHint!.x}%`, top: `${p.schematicHint!.y}%` }} onClick={() => setPlaceId(p.id)}>
                      <span className="d3-pin-dot" aria-hidden="true" />
                      <span className={`d3-pin-label ${PIN_LABEL_POS[p.id] ?? 'd3-lbl-r'}`}>{p.livedName}{p.honesty.freshnessState === 'overdue' ? ' (Due)' : ''}</span>
                    </button>
                  ))}
                  <div style={{ position: 'absolute', left: 16, bottom: 16 }} className="d3-receipt-line">Places without a verified position appear in the list. Tap a place for its sheet.</div>
                </div>
              ) : <div aria-hidden="true" />}
              <div>
                {content.mapPlaces.map(p => (
                  <button key={p.id} type="button" className="d3-navrow" onClick={() => setPlaceId(p.id)}>
                    <span><span className="d3-rowtitle">{p.livedName}</span><br /><span className="d3-sub">{p.statusLine}</span>{p.scopeLine ? <><br /><span className="d3-sub">{p.scopeLine}</span></> : null}<br /><span className="d3-receipt-line"><span className="d3-mono">{p.honesty.checkedDateLine}</span></span></span>
                    <span className="d3-chev">›</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {surface === 'week' && (
          <div>
            <div className="d3-masthead">
              <div style={{ fontSize: 20, fontWeight: 600 }}>{content.meta.weekRangeLabel}</div>
              <div className="d3-stamp">{fmtChecked(content.week.checkedDate)}.</div>
            </div>
            <nav className="d3-week-strip" aria-label="Jump to a day">
              {content.week.days.map(d => <a key={d.date} href={`#d3-day-${d.date}`} className="d3-linkbtn">{d.dayLabel}</a>)}
            </nav>
            <div className="d3-week-filters">
              <button type="button" className={`d3-chip${!weekWide ? ' d3-on' : ''}`} onClick={() => setWeekWide(false)}>Household fit</button>
              <button type="button" className={`d3-chip${weekWide ? ' d3-on' : ''}`} onClick={() => setWeekWide(true)}>Show everything in the week</button>
            </div>
          <div className="d3-week-grid">
            <div>
              {content.week.days.map(day => {
                const evs = day.eventIds.map(id => eventById.get(id)).filter((e): e is EventItem => !!e).filter(e => weekWide || e.registrationStatus !== 'Full');
                const nothing = content.week.dayNothings.find(n => n.id === day.nothingId);
                return (
                  <section key={day.date} id={`d3-day-${day.date}`}>
                    <h3 className="d3-h">{day.dayLabel}</h3>
                    {evs.map(ev => <EventRow key={ev.id} ev={ev} expanded={expanded.has(ev.id)} onToggle={() => toggle(ev.id)} />)}
                    {nothing ? <div className="d3-empty">{nothing.text}<br />{nothing.nextOccurrence}{nothing.action ? <><br />{nothing.action}</> : null}<div className="d3-receipt-line"><span className="d3-mono">{fmtChecked(nothing.checkedDate)}</span></div></div> : null}
                    {evs.length === 0 && !nothing ? <div className="d3-empty">Nothing shown for this filter. Widen the filter above to see the full week.</div> : null}
                  </section>
                );
              })}
            </div>
            <aside>
              <div className="d3-receiptblock">
                <div className="d3-claim" style={{ fontWeight: 600 }}>{content.today.deadlineWarningLine.text}</div>
                <button type="button" className="d3-linkbtn" onClick={() => nav('deadlines')}>Open Deadlines ›</button>
              </div>
              <button type="button" className="d3-navrow" onClick={() => nav('friday')}><span>Friday edition: this weekend, for your family</span><span className="d3-chev">›</span></button>
            </aside>
          </div>
          </div>
        )}

        {surface === 'friday' && (
          <div className="d3-answer-col" style={{ maxWidth: 900 }}>
            <div className="d3-band">
              <div className="d3-serif" style={{ fontSize: 24, fontWeight: 600 }}>{content.fridayEdition.headline}</div>
              <div className="d3-stamp">{content.fridayEdition.assembledAtLabel}</div>
            </div>
            <div className="d3-weekend-grid">
              <section><h2 className="d3-h">Saturday, Dec 5</h2>{content.fridayEdition.saturday.map(ev => <EventRow key={ev.id} ev={ev} expanded={expanded.has(ev.id)} onToggle={() => toggle(ev.id)} />)}</section>
              <section><h2 className="d3-h">Sunday, Dec 6</h2>{content.fridayEdition.sunday.map(ev => <EventRow key={ev.id} ev={ev} expanded={expanded.has(ev.id)} onToggle={() => toggle(ev.id)} />)}</section>
            </div>
            <div className="d3-pair"><div className="d3-claim">{content.fridayEdition.prepLine.text}</div><div className="d3-receipt-line">Source <span className="d3-mono">{content.fridayEdition.prepLine.sourceId}</span>. <span className="d3-mono">{fmtChecked(content.fridayEdition.prepLine.checkedDate)}</span>.</div></div>
            <div className="d3-pair">
              <button type="button" className="d3-pairbtn" onClick={() => toggle('fallback')} aria-expanded={expanded.has('fallback')}>
                <span className="d3-claim">{content.fridayEdition.weatherFallbackLine.text}</span>
                <span className="d3-receipt-line">Source <span className="d3-mono">{content.fridayEdition.weatherFallbackLine.sourceId}</span>. <span className="d3-mono">{fmtChecked(content.fridayEdition.weatherFallbackLine.checkedDate)}</span>.</span>
              </button>
              {expanded.has('fallback') ? <div className="d3-expand">{content.fridayEdition.weatherFallbackLine.basis}</div> : null}
            </div>
            {content.fridayEdition.excludedForFit.map(x => <div key={x.name} className="d3-empty">{x.name}. {x.reason}</div>)}
            <button type="button" className="d3-linkbtn" onClick={() => nav('week')}>Back to the full Week</button>
          </div>
        )}

        {surface === 'deadlines' && (
          <div>
            <div className="d3-masthead">
              <div style={{ fontSize: 20, fontWeight: 600 }}>Deadlines for your household, next 45 days</div>
              <div className="d3-scope">{content.deadlines.scopeLine}</div>
            </div>
            <div className="d3-dead-grid">
              <div className="d3-receiptblock" style={{ background: '#fff' }}>
                <div className="d3-hero-num d3-num">{hero.daysLeft}</div>
                <div className="d3-claim" style={{ fontWeight: 600 }}>{hero.institution} School Choice closes {hero.dateLabel}.</div>
                <div className="d3-claim">{hero.whoFor}</div>
                <div className="d3-receipt-line">{hero.institution}. <span className="d3-mono">{fmtChecked(hero.checkedDate)}</span>.{hero.firstVerifiedDate ? <> First verified <span className="d3-mono">{fmtPlain(hero.firstVerifiedDate)}</span>.</> : null}</div>
                <div style={{ marginTop: 16 }}><span className="d3-btn" aria-disabled="true">{hero.action}</span></div>
                {hero.note ? <div className="d3-receipt-line" style={{ marginTop: 16 }}>{hero.note}</div> : null}
              </div>
              <div>
                <div className="d3-chiprow">
                  {[['all','All'],['school-choice','School Choice'],['private-admissions','Admissions'],['private-aid','Aid'],['event-registration','Events']].map(([k, l]) => (
                    <button key={k} type="button" className={`d3-chip${deadFilter === k ? ' d3-on' : ''}`} onClick={() => setDeadFilter(k)}>{l}</button>
                  ))}
                </div>
                {(() => {
                  /* The earlier build hard-coded "nothing else due in the next 14
                     days" here, which is false against the shared content: the
                     Snowflake registration (5 days left, Full) sits in the same
                     window. The line is now derived from the items themselves. */
                  const urgentOthers = content.deadlines.items.filter(d => d.id !== hero.id && d.daysLeft <= 14);
                  if (urgentOthers.length === 0) return <div className="d3-empty">Nothing else due in the next 14 days.</div>;
                  return <div className="d3-empty">{urgentOthers.map(d => `${d.title}: ${d.daysLeft} days left${d.status ? `, ${d.status}` : ''}`).join('; ')}. Also inside 14 days, in the list below.</div>;
                })()}
                {content.deadlines.items.filter(d => d.id !== hero.id).filter(d => deadFilter === 'all' || d.deadlineClass === deadFilter).map(d => (
                  <div className="d3-pair" key={d.id}>
                    <button type="button" className="d3-pairbtn" onClick={() => toggle(d.id)} aria-expanded={expanded.has(d.id)}>
                      <span className="d3-rowhead">
                        <span><span className="d3-mono d3-num">{d.daysLeft} days</span>{' '}<span className="d3-rowtitle">{d.title}, {d.institution}</span><br /><span className="d3-sub">{d.whoFor}. Closes {d.dateLabel}.</span></span>
                        {statusPill(d.status)}
                      </span>
                      <span className="d3-receipt-line">Source <span className="d3-mono">{d.sourceId}</span>. <span className="d3-mono">{fmtChecked(d.checkedDate)}</span>.{d.fillsEarlyFlag === 'pattern' ? ' Pattern date. Not yet re-read from the school current publication.' : ''}</span>
                    </button>
                    {expanded.has(d.id) ? <div className="d3-expand">{d.note ?? ''}{d.nextWindowOrContact ? <><br />{d.nextWindowOrContact}</> : null}<br />Action: {d.action}.{d.deadlineClass === 'event-registration' ? ' Event registration, not an admissions deadline.' : ''}</div> : null}
                  </div>
                ))}
                {content.deadlines.items.filter(d => d.id !== hero.id).filter(d => deadFilter === 'all' || d.deadlineClass === deadFilter).length === 0 ? <div className="d3-empty">Nothing in this filter. Clear the filter to see every deadline.</div> : null}
                <div className="d3-band">Spring admissions in the next 45 to 91 days: Marist Jan 22, OLA Jan 31, St. Jude Feb 8, in the list above.</div>
              </div>
            </div>
          </div>
        )}

        {surface === 'changes' && (
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <div className="d3-masthead">
              <div style={{ fontSize: 20, fontWeight: 600 }}>Changes Record</div>
              <div className="d3-stamp">Checked weekly. Last checked Nov 28.</div>
              <div className="d3-scope">We check city, landlord, and venue sources. We cannot see member only or closed group announcements.</div>
            </div>
            {[...content.changes].map(c => (
              <article className="d3-change" key={c.id}>
                <div className="d3-change-row">
                  <div className="d3-mono" style={{ fontSize: 14, color: 'var(--d3-text-weak)' }}>{c.eventDateLabel}<br />{c.firstSeenLabel ?? ''}</div>
                  <div>
                    <button type="button" className="d3-pairbtn" onClick={() => toggle(c.id)} aria-expanded={expanded.has(c.id)}>
                      <span className="d3-rowtitle">{c.state}: {c.name}</span>
                      <span className="d3-sub">, {c.area}</span>
                      {c.latenessLine ? <div className="d3-claim">{c.latenessLine}</div> : null}
                      <span className="d3-receipt-line">{c.basisLine}</span>
                    </button>
                    {expanded.has(c.id) ? <div className="d3-expand">Source <span className="d3-mono">{c.sourceId}</span>. <span className="d3-mono">{fmtChecked(c.checkedDate)}</span>. {c.verificationStatus}.</div> : null}
                    {c.correctionNote ? <div className="d3-correction"><div className="d3-claim">{c.correctionNote.text}</div><div className="d3-receipt-line">Correction applied Nov 28. The original is never edited.</div></div> : null}
                  </div>
                </div>
              </article>
            ))}
            <div className="d3-receipt-line" style={{ marginTop: 16 }}>Coming, 1: JETSET Pilates, in the list above. Closed, 1: Wasabi House, in the list above.</div>
            <button type="button" className="d3-linkbtn">Tip us about an opening or closing</button>
          </div>
        )}

        {surface === 'guides' && (
          <div>
            <div className="d3-masthead"><div style={{ fontSize: 20, fontWeight: 600 }}>Guides</div><div className="d3-scope">Whole jobs, walked through.</div><div className="d3-receipt-line">{content.guides.v1SetNote}</div></div>
            {content.guides.indexGroups.map(g => (
              <section key={g.group}>
                <h2 className="d3-h">{g.group}</h2>
                {g.guides.map(guide => guide.id === 'guide-new-resident-index' ? (
                  <button key={guide.id} type="button" className="d3-navrow" onClick={() => nav('guide')}>
                    <span><span className="d3-rowtitle">{guide.title}</span> <span className="d3-pill d3-pill-plain">Featured</span><br /><span className="d3-sub">{guide.whoFor}. {guide.depth}</span><br /><span className="d3-receipt-line"><span className="d3-mono">{fmtChecked(guide.checkedDate)}</span>{guide.stepCount ? <>. {guide.stepCount} steps</> : null}</span></span>
                    <span className="d3-chev">›</span>
                  </button>
                ) : (
                  <div className="d3-pair" key={guide.id}>
                    <button type="button" className="d3-pairbtn" onClick={() => toggle(guide.id)} aria-expanded={expanded.has(guide.id)}>
                      <span className="d3-rowtitle">{guide.title}</span>{guide.id === 'guide-faith-worship' ? <> <span className="d3-pill d3-pill-plain">Directory grade</span></> : null}
                      <br /><span className="d3-sub">{guide.whoFor}</span>
                      <span className="d3-receipt-line"><span className="d3-mono">{fmtChecked(guide.checkedDate)}</span></span>
                    </button>
                    {expanded.has(guide.id) ? <div className="d3-expand">{guide.depth}</div> : null}
                  </div>
                ))}
              </section>
            ))}
            <button type="button" className="d3-navrow" onClick={() => nav('ask')}><span>Ask a rule or a place</span><span className="d3-chev">›</span></button>
          </div>
        )}

        {surface === 'guide' && (
          <div className="d3-guide-grid">
            <div>
              <div className="d3-serif" style={{ fontSize: 24, fontWeight: 600 }}>{content.guides.featuredGuide.title}</div>
              <div className="d3-claim">{content.guides.featuredGuide.whoFor}</div>
              <div className="d3-stamp">{content.guides.featuredGuide.checkedDateLine}</div>
              <div className="d3-band">{content.guides.featuredGuide.outcomeLine}</div>
              {doneSteps.size === content.guides.featuredGuide.steps.length ? <div className="d3-band"><b>You are set up.</b><br />Today is the daily habit from here.<br /><button type="button" className="d3-linkbtn" onClick={() => nav('today')}>Open Today ›</button></div> : null}
              <h2 className="d3-h">Steps</h2>
              {content.guides.featuredGuide.steps.map(s => (
                <button key={s.order} type="button" className="d3-navrow" onClick={() => setOpenStep(s.order)}>
                  <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className={`d3-stepmarker${doneSteps.has(s.order) ? ' d3-done' : ''}`}>{s.order}</span><span>{s.title}</span></span>
                  <span className="d3-sub">{doneSteps.has(s.order) ? 'Done' : openStep === s.order ? 'Current' : 'Not started'}</span>
                </button>
              ))}
              <button type="button" className="d3-navrow" onClick={() => nav('deadlines')}><span>School Choice closes Dec 11</span><span className="d3-chev">›</span></button>
              <button type="button" className="d3-navrow" onClick={() => openPlace('brook-run-park')}><span>Brook Run Park and Dunwoody Library, on the Map</span><span className="d3-chev">›</span></button>
            </div>
            <div>
              {content.guides.featuredGuide.steps.filter(s => s.order === openStep).map(s => (
                <div key={s.order} className="d3-receiptblock" style={{ background: 'var(--d3-fill)' }}>
                  <div className="d3-claim" style={{ fontWeight: 600 }}>Step {s.order}: {s.title}</div>
                  <p className="d3-prose-lg">{s.answer}</p>
                  <div className="d3-claim">{s.action}</div>
                  <div className="d3-receipt-line">Source <span className="d3-mono">{s.sourceId}</span>. <span className="d3-mono">{fmtChecked(s.checkedDate)}</span>. {s.verificationStatus}.</div>
                  <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="d3-btn" onClick={() => { setDoneSteps(prev => { const n = new Set(prev); if (n.has(s.order)) n.delete(s.order); else n.add(s.order); return n; }); if (!doneSteps.has(s.order) && s.order < 6) setOpenStep(s.order + 1); }}>{doneSteps.has(s.order) ? 'Mark not done' : 'Mark done'}</button>
                    {s.order < 6 ? <button type="button" className="d3-chip" onClick={() => setOpenStep(s.order + 1)}>Next step</button> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {surface === 'ask' && (
          <div className="d3-answer-col">
            <h2 className="d3-h">Ask</h2>
            <label htmlFor="d3-askfield" className="d3-claim" style={{ fontWeight: 600 }}>Ask a rule or a place</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <input id="d3-askfield" className="d3-field" style={{ flex: '1 1 260px' }} value={askText} onChange={e => { setAskText(e.target.value); setAskMiss(false); }} placeholder="Ask a rule or a place" onKeyDown={e => { if (e.key === 'Enter') submitAsk(); }} />
              <button type="button" className="d3-btn" onClick={submitAsk}>Ask</button>
            </div>
            <div className="d3-chiprow">
              {content.ask.map(a => <button key={a.id} type="button" className="d3-chip" onClick={() => openAnswer(a.id)}>{a.question}</button>)}
            </div>
            <p className="d3-scope">Answers from Dunwoody verified sources only. Every answer shows its source.</p>
            <p className="d3-claim" style={{ fontWeight: 600 }}>If we cannot source it, we will say so and tell you who can help.</p>
            {askMiss ? <div className="d3-empty">No sourced answer for that wording is in this set. Try one of the questions above, or use the wording tree, fence, or daycare waitlist.</div> : null}
            <h3 className="d3-h">Questions in this set</h3>
            {content.ask.map(a => (
              <button key={a.id} type="button" className="d3-navrow" onClick={() => openAnswer(a.id)}><span>{a.question}</span><span className="d3-chev">›</span></button>
            ))}
          </div>
        )}

        {surface === 'answer' && (
          <div className="d3-answer-col">
            <button type="button" className="d3-linkbtn" onClick={() => nav('ask')}>Back to Ask</button>
            <div className="d3-scope">{answer.question}</div>
            <div className="d3-answer-lead">{answer.plainAnswer.split('. ')[0]}.</div>
            <p className="d3-prose">{answer.plainAnswer}</p>
            {answer.whatThisMeans ? <p className="d3-prose" style={{ marginTop: 16 }}>{answer.whatThisMeans}</p> : null}
            {answer.answerType === 'no-public-source' ? (
              <>
                {answer.gapStatement ? <div className="d3-empty">{answer.gapStatement}</div> : null}
                {answer.directContact ? <div style={{ marginTop: 16 }}><span className="d3-btn">{answer.directContact}</span></div> : null}
                {answer.nearestSourceableFact ? <button type="button" className="d3-navrow" onClick={() => nav('deadlines')}><span>{answer.nearestSourceableFact}</span><span className="d3-chev">›</span></button> : null}
                <div className="d3-receipt-line" style={{ marginTop: 16 }}>Directory facts for Dunwoody Prep were checked Nov 28. There is no source to receipt for the waitlist claim itself, because there is no public source.</div>
              </>
            ) : answer.receipt ? (
              <>
                <div className="d3-receiptblock">
                  {answer.answerType === 'partial' ? <div style={{ marginBottom: 8 }}><span className="d3-pill d3-pill-plain">Partial</span><span className="d3-sub"> Receipt covers only the sourced part below.</span></div> : null}
                  <div className="d3-rb-src">{answer.receipt.sourceName}</div>
                  <div className="d3-rb-line">{answer.receipt.owner}</div>
                  <div className="d3-rb-line d3-mono">{answer.receipt.exactSection}</div>
                  <div className="d3-rb-line d3-mono">{fmtChecked(answer.receipt.checkedDate)}</div>
                  <div className="d3-rb-line">{answer.receipt.sourcePublishedDate ? `Source date: ${answer.receipt.sourcePublishedDate}` : 'Source published date not stated in the record.'}</div>
                  {answer.verificationLabel ? <div className="d3-rb-line">{answer.verificationLabel}</div> : null}
                  <button type="button" className="d3-linkbtn" onClick={() => setPassageOpen(!passageOpen)} aria-expanded={passageOpen}>See the passage summary {passageOpen ? '(close)' : ''}</button>
                  {passageOpen ? <div className="d3-expand" style={{ background: '#fff' }}><b>Passage summary.</b> {answer.receipt.passageSummary}</div> : null}
                </div>
                <div className="d3-stamp">{fmtChecked(answer.receipt.checkedDate)}</div>
                {answer.directContact ? <p className="d3-prose" style={{ marginTop: 16 }}>{answer.directContact}</p> : null}
                {answer.gapStatement ? <div className="d3-empty">{answer.gapStatement}</div> : null}
                {answer.receipt.officialLink ? <p style={{ marginTop: 16 }}><a className="d3-btn" href={answer.receipt.officialLink} target="_blank" rel="noreferrer">Official source page</a></p> : null}
              </>
            ) : <div className="d3-empty">Proof unavailable for this answer in the record.</div>}
            <div className="d3-thumbrow">
              <span className="d3-sub">Was this helpful?</span>
              <button type="button" className={`d3-thumb${thumb === 'up' ? ' d3-on' : ''}`} onClick={() => setThumb('up')}>Helpful</button>
              <button type="button" className={`d3-thumb${thumb === 'down' ? ' d3-on' : ''}`} onClick={() => setThumb('down')}>Not helpful</button>
              <button type="button" className="d3-thumb">Fix this</button>
              {thumb ? <span className="d3-sub">Thanks. Your tap was recorded on this view.</span> : null}
            </div>
          </div>
        )}
      </main>

      {place && surface === 'map' && (
        <div className="d3-sheet-scrim" onClick={() => setPlaceId(null)}>
          <div className="d3-sheet" role="dialog" aria-modal="true" aria-label={place.livedName} onClick={e => e.stopPropagation()}>
            <div className="d3-sheet-head">
              <div>
                <div className="d3-sheet-name">{place.livedName}</div>
                {place.scopeLine ? <div className="d3-claim">{place.scopeLine}</div> : null}
                <div className="d3-sub">{place.officialName}. {place.address}</div>
              </div>
              <button type="button" className="d3-chip" onClick={() => setPlaceId(null)} aria-label="Close place sheet">Close</button>
            </div>
            <div className="d3-sheet-body">
              <p className="d3-claim" style={{ fontWeight: 600, marginTop: 16 }}>{place.statusLine}</p>
              {place.phone ? <p className="d3-claim">Phone: {place.phone}</p> : null}
              {place.mentalModelDetails.map((d, i) => (
                <div className="d3-pair" key={i}>
                  <button type="button" className="d3-pairbtn" onClick={() => toggle(place.id + i)} aria-expanded={expanded.has(place.id + i)}>
                    <span className="d3-claim">{d.text}</span>
                    <span className="d3-receipt-line"><span className="d3-mono">{place.honesty.checkedDateLine}</span>. {d.verificationStatus}.</span>
                  </button>
                  {expanded.has(place.id + i) ? <div className="d3-expand">{d.basis}</div> : null}
                </div>
              ))}
              <div className="d3-receipt-line" style={{ margin: '16px 0' }}><span className="d3-mono">{place.honesty.checkedDateLine}</span>{place.honesty.freshnessState === 'overdue' ? '. Due for re-check.' : ''}</div>
              {place.interiorCollapsed ? (
                <div className="d3-empty">Interior detail held until re-check. {place.honesty.checkedDateLine}.</div>
              ) : place.interiorZones.length ? (
                <div><h3 className="d3-h">Inside</h3>{place.interiorZones.map(z => <div className="d3-pair" key={z.label}><span className="d3-rowtitle">{z.label}</span><br /><span className="d3-sub">{z.detail}</span></div>)}</div>
              ) : null}
              {place.standingTable ? (
                <div><h3 className="d3-h">Standing facts</h3><table className="d3-table"><tbody>{place.standingTable.map(r => <tr key={r.label}><td>{r.label}</td><td>{r.value}</td></tr>)}</tbody></table>{place.standingTableNote ? <div className="d3-receipt-line">{place.standingTableNote}</div> : null}</div>
              ) : null}
              {place.gapField ? <div className="d3-empty"><b>{place.gapField.label}.</b> {place.gapField.gapText}<br />{place.gapField.contactText}</div> : null}
              <button type="button" className="d3-navrow" onClick={() => { setPlaceId(null); nav('week'); }}><span>See this place in the Week</span><span className="d3-chev">›</span></button>
              <button type="button" className="d3-linkbtn">Fix this</button>
            </div>
            <div className="d3-sheet-foot">
              <span className="d3-btn" style={{ width: '100%' }}>{place.phone ? `Call ${place.phone}` : place.id === 'mill-glen-club' ? 'Standing facts above' : 'Directions'}</span>
            </div>
          </div>
        </div>
      )}

      <nav className="d3-bottomnav" aria-label="Primary">
        {navItems.slice(0, 4).map(([k, label]) => <button key={k} type="button" className={surface === k ? 'd3-on' : ''} onClick={() => nav(k)}>{label}</button>)}
        <button type="button" className={surface === 'ask' || surface === 'answer' ? 'd3-on' : ''} onClick={() => nav('ask')}>Ask</button>
      </nav>
    </div>
  );
}
