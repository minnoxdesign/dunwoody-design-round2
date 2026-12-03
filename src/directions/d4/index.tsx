import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { content } from '../../data/content';
import type { PlaceItem, EventItem, DeadlineItem } from '../../data/content';
import { go, initialSurface, initialParam } from '../../lib/nav';
import './d4.css';

type Surface = 'today' | 'map' | 'week' | 'friday' | 'deadlines' | 'changes' | 'guides' | 'guide' | 'ask' | 'answer';
type TrayH = 'glance' | 'half' | 'full' | 'closed';
const SURFACES: Surface[] = ['today', 'map', 'week', 'friday', 'deadlines', 'changes', 'guides', 'guide', 'ask', 'answer'];

function shapeFor(place: PlaceItem): { cls: string; glyph: string } {
  switch (place.placeClass) {
    case 'Parks & nature': return { cls: 'circle', glyph: '●' };
    case 'Civic & library': return { cls: 'square', glyph: '■' };
    case 'Faith & worship': return { cls: 'diamond', glyph: '◆' };
    case 'Clubs': return { cls: 'house', glyph: '⌂' };
    case 'Makers & food': return { cls: 'circle', glyph: '◉' };
    case 'Arts & culture': return { cls: 'tri', glyph: '▲' };
    case 'District anchor': return { cls: 'ring', glyph: '◎' };
    default: return { cls: 'circle', glyph: '●' };
  }
}
function statusDot(status: string) {
  if (status === 'Open') return <span className="d4-status"><span className="d4-status-dot d4-status-dot--open" />Open</span>;
  if (status === 'Filling') return <span className="d4-status"><span className="d4-status-dot d4-status-dot--filling" />Filling</span>;
  if (status === 'Full' || status === 'Closed') return <span className="d4-status d4-status--full"><span className="d4-status-sq" />{status}</span>;
  return <span className="d4-status">{status}</span>;
}
function eventStatusWord(e: EventItem): string {
  if (e.registrationStatus === 'Full') return 'Full';
  return e.registrationStatus;
}

export default function Direction4() {
  const initS = initialSurface(SURFACES, 'today') as Surface;
  const initPlace = initialParam('place');
  const initAsk = initialParam('ask');
  const [surface, setSurface] = useState<Surface>(initAsk && initS === 'answer' ? 'answer' : initS);
  const [trayH, setTrayH] = useState<TrayH>(() => {
    if (initPlace) return 'half';
    if (initS === 'map') return 'closed';
    if (initS === 'friday' || initS === 'deadlines' || initS === 'changes' || initS === 'guide' || initS === 'ask' || initS === 'answer') return 'half';
    return 'glance';
  });
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(initPlace);
  /* The open place tray closes with Esc from anywhere (gate protocol A1);
     the tray handle keeps its own Esc for the surface tray. */
  useEffect(() => {
    if (!selectedPlaceId) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedPlaceId(null); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [selectedPlaceId]);
  const [selectedAskId, setSelectedAskId] = useState<string | null>(initAsk || 'ask-tree-removal');
  const [selectedDay, setSelectedDay] = useState<string>('2026-11-30');
  const [showList, setShowList] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [askDraft, setAskDraft] = useState('');
  const [askNoMatch, setAskNoMatch] = useState(false);
  const [layers, setLayers] = useState<string[]>(['Parks & nature', 'Civic & library', 'Arts & culture', 'Changes']);
  const [mapReady, setMapReady] = useState(false);
  const [receiptOpenPlace, setReceiptOpenPlace] = useState(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const dragRef = useRef<{ startY: number; startH: TrayH } | null>(null);

  const places = content.mapPlaces;
  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const selectedPlace = selectedPlaceId ? placeById.get(selectedPlaceId) || null : null;
  const heroDeadline = content.deadlines.items.find((d) => d.id === content.deadlines.heroId) || content.deadlines.items[0];
  const selectedAsk = content.ask.find((a) => a.id === selectedAskId) || content.ask[0];

  const todayPlaceIds = useMemo(() => new Set(content.today.fullDayList.map((e) => e.placeId).filter(Boolean) as string[]), []);
  const weekEventById = useMemo(() => new Map(content.week.events.map((e) => [e.id, e])), []);
  const dayPlaceIds = useMemo(() => {
    const day = content.week.days.find((d) => d.date === selectedDay);
    if (!day) return new Set<string>();
    const s = new Set<string>();
    day.eventIds.forEach((id) => { const ev = weekEventById.get(id); if (ev?.placeId) s.add(ev.placeId); });
    return s;
  }, [selectedDay, weekEventById]);
  const weekendPlaceIds = useMemo(() => {
    const s = new Set<string>();
    [...content.fridayEdition.saturday, ...content.fridayEdition.sunday].forEach((e) => { if (e.placeId) s.add(e.placeId); });
    return s;
  }, []);

  function dimSetForSurface(): Set<string> | null {
    if (selectedPlaceId) return null;
    if (surface === 'today') return todayPlaceIds;
    if (surface === 'week') return dayPlaceIds;
    if (surface === 'friday') return weekendPlaceIds;
    if (surface === 'deadlines') return new Set(['city-hall']);
    if (surface === 'changes') return new Set<string>();
    return null;
  }

  // Init Leaflet once, never unmount
  useEffect(() => {
    if (!mapRef.current || leafletRef.current) return;
    const map = L.map(mapRef.current, { zoomControl: true, attributionControl: true });
    // Tile diagnosis (verified by probe): the layer was added and the tile pane
    // renders correctly, but tile.openstreetmap.org refuses or fails requests
    // from clients that send no Referer (it serves a block tile or the request
    // fails outright in restricted browsers), leaving the beige container
    // background showing through failed tile images. Two fixes: send an
    // explicit referrer policy so OSM always sees the page origin, and fall
    // back per tile to the German OSM tile host (same OpenStreetMap
    // cartography) whenever a primary tile errors, so streets always render.
    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      referrerPolicy: 'strict-origin-when-cross-origin',
    });
    tileLayer.on('tileerror', (e: L.TileErrorEvent) => {
      const img = e.tile as HTMLImageElement;
      if (img.dataset.d4Fallback) return;
      img.dataset.d4Fallback = '1';
      img.src = `https://tile.openstreetmap.de/${e.coords.z}/${e.coords.x}/${e.coords.y}.png`;
    });
    tileLayer.addTo(map);
    leafletRef.current = map;
    places.forEach((p) => {
      if (p.lat == null || p.lng == null) return;
      const sh = shapeFor(p);
      const overdue = p.honesty.freshnessState === 'overdue';
      /* Eastern pins (Brook Run Park and its DHA Farmers Market sub-place)
         carry their labels on the left of the symbol: a right-side label ran
         off the phone viewport in the first build. */
      const flip = p.lng >= -84.31 || p.id === 'city-hall';
      const icon = L.divIcon({
        className: 'd4-pin-wrap',
        html: `<div class="d4-pin-inner${flip ? ' d4-pin-inner--flip' : ''}"><div class="d4-pin-sym d4-pin-sym--${sh.cls}"><span>${sh.glyph}</span></div><div class="d4-pin-label">${p.livedName}${overdue ? '<small>Not re-checked since Sep</small>' : ''}</div></div>`,
        iconSize: [160, 36], iconAnchor: flip ? [150, 16] : [16, 16],
      });
      /* The DHA Farmers Market site shares Brook Run Park's exact coordinates
         in the shared content (the market is at the park), so the two pins
         stacked into one. Nudge the sub-place pin a few metres north-east so
         both stay visible and tappable; the spec carries DHA as a sub-place
         of Brook Run, labelled at Brook Run. */
      const mLat = p.id === 'dha-farmers-market-site' ? p.lat + 0.0048 : p.lat;
      const mLng = p.lng;
      const m = L.marker([mLat, mLng], { icon, keyboard: true, title: p.livedName }).addTo(map);
      m.on('click', () => { setSelectedPlaceId(p.id); setTrayH('half'); });
      markersRef.current.set(p.id, m);
    });
    // Fit every pin inside the visible map area on load. The first build's
    // padding left only ~294px of width for a 5.8km span, which forced
    // zoom 12: the nine places shrank into the middle of a metro-Atlanta
    // frame and the subject stopped owning the glance. The tighter side
    // padding lets the fit reach zoom 13 on phone, where the slice fills
    // the frame; the top padding still clears the floating overlay stack,
    // and the wide right padding leaves room for the pin labels that extend
    // right of each symbol on desktop (eastern labels flip left on phone).
    const fitAllPins = () => {
      const pts = places.filter((p) => p.lat != null && p.lng != null).map((p) => L.latLng(p.lat as number, p.lng as number));
      if (pts.length === 0) return;
      const wide = (mapRef.current?.clientWidth || 0) >= 1024;
      /* Zoom 13 is the tightest fit that holds all nine places at 390px:
         the pin span is 367px of the 390, so the two edge pins (St. Jude
         west, Brook Run east) sit at the frame edge with a few px of symbol
         bleed, the normal map convention for a fitted view. Zoom 12 fits
         everything but collapses the civic cluster into illegibility,
         which the spec bans outright. */
      map.fitBounds(L.latLngBounds(pts), {
        paddingTopLeft: L.point(wide ? 40 : 8, wide ? 120 : 262),
        paddingBottomRight: L.point(wide ? 190 : -8, wide ? 48 : 110),
        maxZoom: 14,
      });
    };
    fitAllPins();
    setMapReady(true);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    const t = setTimeout(() => { map.invalidateSize(); fitAllPins(); }, 160);
    return () => { clearTimeout(t); window.removeEventListener('resize', onResize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update pin dimming + selection styling
  useEffect(() => {
    const focus = dimSetForSurface();
    markersRef.current.forEach((marker, id) => {
      const el = marker.getElement();
      if (!el) return;
      const inner = el.querySelector('.d4-pin-inner') as HTMLElement | null;
      if (!inner) return;
      inner.parentElement?.classList.toggle('d4-pin--selected', id === selectedPlaceId);
      const wrap = el.firstElementChild as HTMLElement | null;
      let dim = false;
      if (focus && focus.size > 0 && !focus.has(id)) dim = true;
      if (surface === 'changes') dim = false;
      // layer filtering: if place class not in layers and class is Parks/Civic/Arts, dim; Changes layer is separate
      if (['Parks & nature', 'Civic & library', 'Arts & culture'].includes(placeById.get(id)?.placeClass || '') && !layers.includes(placeById.get(id)!.placeClass)) dim = true;
      el.style.opacity = dim ? '0.3' : '1';
      void wrap;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface, selectedPlaceId, selectedDay, layers, mapReady]);

  useEffect(() => {
    if (selectedPlace && selectedPlace.lat != null && selectedPlace.lng != null && leafletRef.current) {
      leafletRef.current.flyTo([selectedPlace.lat, selectedPlace.lng], 15, { duration: 0.28 });
    }
  }, [selectedPlaceId]); // eslint-disable-line

  function navTo(s: Surface) {
    setSurface(s); setSelectedPlaceId(null); setShowList(false); setShowReceipt(false);
    if (s === 'map') setTrayH('closed');
    else if (s === 'today' || s === 'week') setTrayH('glance');
    else setTrayH('half');
  }
  function openPlace(id: string) { setSelectedPlaceId(id); setTrayH('half'); setReceiptOpenPlace(false); }
  function openAnswer(id: string) { setSelectedAskId(id); setSurface('answer'); setTrayH('half'); setShowReceipt(false); }
  function submitAsk() {
    const q = askDraft.toLowerCase();
    if (/tree|arborist|remove|removal|cut down/.test(q)) return openAnswer('ask-tree-removal');
    if (/fence|wall|hedge/.test(q)) return openAnswer('ask-fence-partial');
    if (/daycare|waitlist|waiting|childcare|preschool|nursery/.test(q)) return openAnswer('ask-daycare-waitlist');
    setAskNoMatch(true);
  }
  function panToPlace(id: string | null) {
    if (!id) return;
    const p = placeById.get(id);
    if (p && p.lat != null && p.lng != null) leafletRef.current?.flyTo([p.lat, p.lng], 14, { duration: 0.28 });
  }
  function cycleTray() {
    setTrayH((h) => (h === 'glance' ? 'half' : h === 'half' ? 'full' : h === 'full' ? 'glance' : 'glance'));
  }
  function onHandlePointerDown(e: React.PointerEvent) {
    dragRef.current = { startY: e.clientY, startH: trayH };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onHandlePointerUp(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    dragRef.current = null;
    if (Math.abs(dy) < 8) { cycleTray(); return; }
    if (dy > 60) setTrayH((h) => (h === 'glance' ? 'half' : 'full'));
    else if (dy < -60) setTrayH((h) => (h === 'full' ? 'half' : h === 'half' ? 'glance' : 'closed'));
  }
  function toggleLayer(cls: string) { setLayers((prev) => (prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls])); }

  const isNavActive = (s: Surface) => {
    if (s === 'today') return surface === 'today';
    if (s === 'map') return surface === 'map' && !selectedPlace;
    if (s === 'week') return surface === 'week' || surface === 'friday';
    if (s === 'deadlines') return surface === 'deadlines';
    return false;
  };

  // ---------- Row renderers ----------
  function EventRow({ e, showDay }: { e: EventItem; showDay?: boolean }) {
    const full = e.registrationStatus === 'Full';
    return (
      <button type="button" className="d4-row d4-row--event" onClick={() => { if (e.placeId) { openPlace(e.placeId); } }}>
        <span className="d4-row-time">{showDay ? e.dayLabel.replace(', Nov ', ' ').replace(', Dec ', ' ') + ' ' : ''}{e.time || 'No time stated'}</span>
        <span className="d4-row-main">
          <span className="d4-row-name">{e.name}</span>
          <span className="d4-row-sub" style={{ display: 'block' }}>{e.place}{e.ageFit ? ` · ${e.ageFit}` : ''}</span>
          {e.note ? <span className="d4-row-sub" style={{ display: 'block' }}>{e.note}</span> : null}
        </span>
        <span className="d4-row-status">{full ? statusDot('Full') : <span className="d4-status">{eventStatusWord(e)}</span>}</span>
        {e.placeId ? <span className="d4-row-chev" aria-hidden>›</span> : null}
      </button>
    );
  }
  function DeadlineRow({ d }: { d: DeadlineItem }) {
    const placeMap: Record<string, string> = { 'library-snowflake-full': 'dunwoody-library', 'dcsd-school-choice': 'city-hall', 'stjude-admissions': 'st-jude-the-apostle' };
    return (
      <button type="button" className="d4-row d4-row--event" onClick={() => panToPlace(placeMap[d.id] || null)}>
        <span className="d4-row-days">{d.daysLeft} days</span>
        <span className="d4-row-main">
          <span className="d4-row-name">{d.title}: {d.institution}</span>
          <span className="d4-row-sub" style={{ display: 'block' }}>{d.whoFor}. Register by {d.dateLabel}.</span>
          {d.fillsEarlyFlag === 'pattern' ? <span className="d4-row-sub" style={{ display: 'block' }}>Pattern date until the school current publication is re-read.</span> : null}
          {d.status === 'Full' && d.nextWindowOrContact ? <span className="d4-row-sub" style={{ display: 'block' }}>Contact: {d.nextWindowOrContact}</span> : null}
          {d.note ? <span className="d4-row-sub" style={{ display: 'block' }}>{d.note}</span> : null}
        </span>
        <span className="d4-row-status">{statusDot(d.status)}</span>
        <span className="d4-row-chev" aria-hidden>›</span>
      </button>
    );
  }

  // ---------- Tray content per surface ----------
  function renderTrayBody() {
    if (showList) return renderListParity();
    if (selectedPlace) return renderPlaceSheet(selectedPlace);
    switch (surface) {
      case 'today': return renderToday(false);
      case 'map': return renderMapPanel();
      case 'week': return renderWeek();
      case 'friday': return renderFriday();
      case 'deadlines': return renderDeadlines();
      case 'changes': return renderChanges();
      case 'guides': return renderGuidesIndex();
      case 'guide': return renderGuidePage();
      case 'ask': return renderAsk();
      case 'answer': return renderAnswer();
      default: return renderToday(false);
    }
  }
  function trayTitle(): { kicker: string; title: string; sub?: string; titleClass?: string } {
    if (showList) return { kicker: 'List parity', title: 'Places in list form', sub: 'Same facts as the pins and sheets. Dunwoody Village is listed by address with no pin, because its coordinates are not verified.' };
    if (selectedPlace) return { kicker: selectedPlace.placeClass, title: selectedPlace.livedName, sub: selectedPlace.scopeLine || selectedPlace.address, titleClass: 'd4-tray-title--19' };
    switch (surface) {
      case 'today': return { kicker: 'Today · The Atlas', title: content.meta.editionDateLabel.replace(', 2026', ''), sub: content.meta.assemblyStamp };
      case 'map': return { kicker: 'Map', title: 'Mill Glen to Brook Run', sub: '9 places, 8 with verified pins. 1 listed by address.' };
      case 'week': return { kicker: 'Week', title: content.week.rangeLabel, sub: `Checked Nov 28, 2026. ${content.meta.assemblyStamp}` };
      case 'friday': return { kicker: 'Friday edition', title: content.fridayEdition.headline, sub: content.fridayEdition.assembledAtLabel };
      case 'deadlines': return { kicker: 'Deadlines', title: 'Deadlines for your household', sub: content.deadlines.scopeLine };
      case 'changes': return { kicker: 'Changes Record', title: 'Changes Record', sub: 'Checked weekly. Last checked Nov 28, 2026.' };
      case 'guides': return { kicker: 'Guides', title: 'Guides', sub: content.guides.v1SetNote };
      case 'guide': return { kicker: 'Guide', title: content.guides.featuredGuide.title, sub: `${content.guides.featuredGuide.whoFor}. ${content.guides.featuredGuide.checkedDateLine}.` };
      case 'ask': return { kicker: 'Ask', title: 'Ask Dunwoody', sub: 'Answers from Dunwoody verified sources only. Every answer shows its source.' };
      case 'answer': return { kicker: 'Answer', title: selectedAsk.question, sub: selectedAsk.verificationLabel || undefined, titleClass: 'd4-tray-title--19' };
    }
  }

  function renderToday(expanded: boolean) {
    void expanded;
    return (
      <div>
        <div className="d4-line"><strong>Weather: </strong>{content.today.weather.line}<div className="d4-small d4-tert" style={{ marginTop: 4 }}>{content.today.weather.basis}</div></div>
        {content.today.disruptionGroup.map((d, i) => (
          <div key={i} className="d4-disruption"><p>{d.kind === 'couldnt-check' ? <><strong>Road work: we could not check a feed for today. </strong>{d.text} {(d as { action?: string }).action || ''}</> : d.text}</p></div>
        ))}
        <p className="d4-section-label" style={{ marginTop: 16 }}>Today shortlist, in map scan order</p>
        {content.today.shortlist.map((e) => <EventRow key={e.id} e={e} />)}
        <div className="d4-group-gap" />
        <div className="d4-line"><strong>Deadline: </strong>{content.today.deadlineWarningLine.text} <button type="button" className="d4-btn-text" onClick={() => navTo('deadlines')}>Open Deadlines</button></div>
        <div className="d4-line">{content.today.notYetLine.text} {content.today.notYetLine.opensLabel}</div>
        <p className="d4-section-label" style={{ marginTop: 16 }}>Full day</p>
        {content.today.fullDayList.map((e) => <EventRow key={e.id} e={e} />)}
        <div className="d4-line" style={{ marginTop: 12 }}><strong>Could not check: </strong>{content.patterns.couldntCheckH3.example}</div>
        <p className="d4-section-label" style={{ marginTop: 16 }}>Tomorrow</p>
        {content.today.tomorrowPreview.map((e) => <EventRow key={e.id} e={e} />)}
        <p className="d4-small d4-tert" style={{ marginTop: 16 }}>{content.meta.scopeLineToday} Today checks Dunwoody core sources each morning.</p>
      </div>
    );
  }
  function renderMapPanel() {
    return (
      <div>
        <p className="d4-body">Tap a pin to open its place tray. Use List for the same places in list form. Every place stays findable in the list at every band.</p>
        <p className="d4-section-label" style={{ marginTop: 16 }}>Places</p>
        {places.map((p) => (
          <button key={p.id} type="button" className="d4-row" onClick={() => { if (p.lat != null) openPlace(p.id); else { setShowList(true); setTrayH('full'); } }}>
            <span className="d4-row-main"><span className="d4-row-name">{p.livedName}</span><span className="d4-row-sub" style={{ display: 'block' }}>{p.scopeLine ? p.scopeLine + ' ' : ''}{p.statusLine}</span><span className="d4-row-sub" style={{ display: 'block' }}>{p.honesty.checkedDateLine}</span></span>
            <span className="d4-row-chev" aria-hidden>›</span>
          </button>
        ))}
        <div className="d4-menu-row">
          <button type="button" className="d4-btn-secondary" onClick={() => navTo('changes')}>Changes Record</button>
          <button type="button" className="d4-btn-secondary" onClick={() => navTo('guides')}>Guides</button>
          <button type="button" className="d4-btn-secondary" onClick={() => navTo('ask')}>Ask</button>
        </div>
      </div>
    );
  }
  function renderListParity() {
    return (
      <div>
        <p className="d4-body d4-muted">By area, then by name. Status and checked date sit in the same position on every row.</p>
        {places.map((p) => (
          <div key={p.id} style={{ borderBottom: '1px solid var(--line-hair)', padding: '12px 4px' }}>
            <button type="button" className="d4-row" style={{ borderBottom: 'none', padding: 0 }} onClick={() => openPlace(p.id)}>
              <span className="d4-row-main"><span className="d4-row-name">{p.livedName}</span><span className="d4-row-sub" style={{ display: 'block' }}>{p.address}</span>{p.scopeLine ? <span className="d4-row-sub" style={{ display: 'block' }}>{p.scopeLine}</span> : null}<span className="d4-row-sub" style={{ display: 'block' }}>{p.statusLine}</span><span className="d4-row-sub" style={{ display: 'block' }}>{p.honesty.checkedDateLine}{p.lat == null ? '. No pin: coordinates not verified.' : ''}</span></span>
              <span className="d4-row-chev" aria-hidden>›</span>
            </button>
            {p.interiorZones.length > 0 && !p.interiorCollapsed ? <p className="d4-small d4-muted" style={{ margin: '6px 0 0' }}>Inside: {p.interiorZones.map((z) => z.label).join(', ')}.</p> : null}
            {p.interiorCollapsed ? <p className="d4-small" style={{ margin: '6px 0 0' }}>Interior collapsed. {p.statusLine}</p> : null}
          </div>
        ))}
      </div>
    );
  }
  function renderPlaceSheet(p: PlaceItem) {
    const isVillage = p.id === 'dunwoody-village';
    return (
      <div>
        {/* Tray header already carries the place name and the scope line or
            address, so the body opens with the status and never repeats them.
            The street address stays in the body only when the header is
            showing the scope line instead of the address. */}
        <p className="d4-body" style={{ margin: 0, fontWeight: 600 }}>{p.statusLine}</p>
        {p.phone ? <p className="d4-small" style={{ margin: '6px 0 0' }}>Phone: <span className="d4-tabular">{p.phone}</span></p> : null}
        {p.scopeLine ? <p className="d4-small d4-muted" style={{ margin: '6px 0 0' }}>{p.address}</p> : null}
        {p.mentalModelDetails.map((d, i) => (
          <div key={i} className="d4-line" style={{ marginTop: 10 }}><span>{d.text}</span><div className="d4-small d4-tert" style={{ marginTop: 4 }}>{d.verificationStatus === 'verified' ? 'Verified' : 'Evidenced'}: {d.basis}</div></div>
        ))}
        {p.interiorCollapsed ? (
          <div className="d4-line" style={{ marginTop: 12 }}><strong>Not re-checked since Sep. Call to confirm.</strong><div className="d4-small" style={{ marginTop: 4 }}>{p.honesty.checkedDateLine}. Interior is not shown until the detail itself is re-checked.</div></div>
        ) : p.interiorZones.length > 0 ? (
          <div className="d4-interior" aria-label={`Inside ${p.livedName}`}>
            <p className="d4-h2">Inside {p.livedName}</p>
            <p className="d4-small d4-muted" style={{ margin: '4px 0 0' }}>Zones grow out of the pin. Numbers match the lines below.</p>
            <div className="d4-interior-grid">
              {p.interiorZones.map((z, i) => (
                <div key={i} className="d4-zone"><span className="d4-zone-num">{i + 1}</span><div className="d4-zone-label">{z.label}</div><div className="d4-zone-detail">{z.detail}</div></div>
              ))}
            </div>
            <ol style={{ margin: '12px 0 0', paddingLeft: 22 }}>
              {p.interiorZones.map((z, i) => <li key={i} className="d4-small" style={{ marginBottom: 4 }}><strong>{z.label}: </strong>{z.detail}</li>)}
            </ol>
            {p.id === 'dunwoody-nature-center' ? <p className="d4-small d4-tert" style={{ marginTop: 8 }}>Playscape split note: a toddler and big-kid split is evidenced and not yet field verified, so the playscape is drawn as one zone.</p> : null}
            {p.id === 'mill-glen-club' ? <p className="d4-small d4-tert" style={{ marginTop: 8 }}>Rear gate detail is evidenced, listing claim, not field verified.</p> : null}
          </div>
        ) : null}
        {p.standingTable ? (
          <div style={{ marginTop: 16 }}><p className="d4-section-label">Standing facts</p><dl className="d4-deflist">{p.standingTable.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>{p.standingTableNote ? <p className="d4-small d4-tert" style={{ marginTop: 8 }}>{p.standingTableNote}</p> : null}</div>
        ) : null}
        {p.gapField ? <div className="d4-line" style={{ marginTop: 12 }}><strong>{p.gapField.label}: </strong>{p.gapField.gapText} {p.gapField.contactText}</div> : null}
        <p className="d4-small d4-tert" style={{ marginTop: 16 }}>{p.honesty.checkedDateLine}. Cadence: {p.honesty.cadenceClass}. Status: {p.honesty.verificationStatus}.</p>
        <div style={{ marginTop: 8 }}>
          <button type="button" className="d4-btn-text" onClick={() => setReceiptOpenPlace((v) => !v)} aria-expanded={receiptOpenPlace}>{receiptOpenPlace ? 'Hide the source' : 'See the source'}</button>
          {receiptOpenPlace ? <div className="d4-receipt"><p className="d4-small" style={{ margin: 0 }}><strong>Source basis: </strong>{p.coordinateBasis || 'No coordinates verified for this place. Listed by address only.'}</p>{p.honesty.verificationNote ? <p className="d4-small" style={{ margin: '8px 0 0' }}>{p.honesty.verificationNote}</p> : null}<p className="d4-small" style={{ margin: '8px 0 0' }}>Fix this: if a fact here is wrong, use Fix this on the owning surface record so the map, list, and sheet update together.</p></div> : null}
        </div>
        {isVillage ? <p className="d4-small d4-tert" style={{ marginTop: 8 }}>This place has no map pin in this build because its coordinates are not verified. It is fully readable here and in List.</p> : null}
      </div>
    );
  }
  function renderWeek() {
    const dayGroups = content.week.days;
    return (
      <div>
        <div className="d4-daystrip" role="group" aria-label="Jump to a day">
          {dayGroups.map((d) => {
            const short = d.dayLabel.split(',')[0].slice(0, 3);
            const num = d.date.slice(8);
            return <button key={d.date} type="button" className="d4-daybtn" aria-pressed={selectedDay === d.date} onClick={() => setSelectedDay(d.date)}>{short}<small>{num === '30' ? 'Nov 30' : 'Dec ' + Number(num)}</small></button>;
          })}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <span className="d4-chip" aria-pressed="true">Household fit ✓</span>
          <button type="button" className="d4-chip" onClick={() => navTo('friday')}>Friday edition ›</button>
        </div>
        {dayGroups.map((dg) => {
          const evts = dg.eventIds.map((id) => weekEventById.get(id)).filter(Boolean) as EventItem[];
          const nothing = dg.nothingId ? content.week.dayNothings.find((n) => n.id === dg.nothingId) : null;
          const isFocus = dg.date === selectedDay;
          return (
            <section key={dg.date} style={{ opacity: isFocus ? 1 : 0.92, marginBottom: 24 }}>
              <p className="d4-h2" style={{ marginBottom: 4 }}>{dg.dayLabel}{isFocus ? ' · on the map now' : ''}</p>
              {evts.map((e) => <EventRow key={e.id} e={e} />)}
              {nothing ? <div className="d4-line" style={{ marginTop: 8 }}>{nothing.text}{nothing.nextOccurrence ? <> {nothing.nextOccurrence}</> : null}{nothing.action ? <> {nothing.action}</> : null}</div> : null}
            </section>
          );
        })}
        <div className="d4-line"><strong>Deadline this week: </strong>{content.today.deadlineWarningLine.text}</div>
        <div className="d4-line">Season: {content.today.notYetLine.text}</div>
      </div>
    );
  }
  function renderFriday() {
    return (
      <div>
        <p className="d4-small d4-muted" style={{ margin: '0 0 16px' }}>The map behind shows Saturday and Sunday places only.</p>
        <p className="d4-section-label">Saturday, Dec 5</p>
        {content.fridayEdition.saturday.map((e) => <EventRow key={e.id} e={e} />)}
        <div className="d4-group-gap" />
        <p className="d4-section-label">Sunday, Dec 6</p>
        {content.fridayEdition.sunday.map((e) => <EventRow key={e.id} e={e} />)}
        <div className="d4-group-gap" />
        <div className="d4-darkband"><strong>Deadline: </strong>{content.fridayEdition.prepLine.text}</div>
        <div className="d4-line" style={{ marginTop: 12 }}>{content.fridayEdition.weatherFallbackLine.text}<div className="d4-small d4-tert" style={{ marginTop: 4 }}>{content.fridayEdition.weatherFallbackLine.basis}</div></div>
        {content.fridayEdition.excludedForFit.map((x) => <p key={x.name} className="d4-small d4-muted" style={{ marginTop: 12 }}>Excluded for fit: {x.name}. {x.reason}</p>)}
        <button type="button" className="d4-btn-text" onClick={() => navTo('week')}>Back to the full Week</button>
      </div>
    );
  }
  function renderDeadlines() {
    const rest = content.deadlines.items.filter((d) => d.id !== heroDeadline.id).sort((a, b) => a.daysLeft - b.daysLeft);
    const urgent = rest.filter((d) => d.daysLeft <= 14);
    const later = rest.filter((d) => d.daysLeft > 14);
    return (
      <div>
        <div className="d4-hero">
          <p className="d4-caption" style={{ margin: '0 0 6px' }}>Nearest deadline</p>
          <p style={{ margin: 0 }}><span className="d4-hero-num d4-tabular">{heroDeadline.daysLeft}</span> <span className="d4-body" style={{ fontWeight: 600 }}>days left</span></p>
          <p className="d4-h2" style={{ margin: '8px 0 4px' }}>{heroDeadline.title}</p>
          <p className="d4-small" style={{ margin: 0 }}>{heroDeadline.institution}. {heroDeadline.whoFor}.</p>
          <p className="d4-small" style={{ margin: '6px 0 0' }}>Register by <span className="d4-tabular">{heroDeadline.dateLabel}</span>. {statusDot(heroDeadline.status)}</p>
          <p className="d4-small d4-tert" style={{ margin: '6px 0 0' }}>First verified {heroDeadline.firstVerifiedDate}. Checked {heroDeadline.checkedDate}.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}><span className="d4-chip" aria-pressed="true">Household match ✓</span></div>
        <p className="d4-section-label">Urgent, 14 days or fewer</p>
        {urgent.length === 0 ? <div className="d4-line">Nothing else due in the next 14 days beyond the hero above. The group is honestly thin and is not padded.</div> : urgent.map((d) => <DeadlineRow key={d.id} d={d} />)}
        <p className="d4-section-label" style={{ marginTop: 20 }}>Season cliff and later</p>
        {later.map((d) => <DeadlineRow key={d.id} d={d} />)}
        <p className="d4-small d4-tert" style={{ marginTop: 12 }}>Next cliff beyond the window is carried in the list above in days left order. No date rolls forward from last year without re-verification.</p>
      </div>
    );
  }
  function renderChanges() {
    const entries = content.changes;
    const coming = entries.filter((c) => c.state === 'Coming');
    const closed = entries.filter((c) => c.state === 'Closed');
    return (
      <div>
        <p className="d4-small d4-muted" style={{ marginTop: 0 }}>Coverage: openings, closings, and corrections in monitored Dunwoody sources. Full coverage detail sits behind See the source on each entry. Any entry whose state cannot be evidenced stays in the queue and is not teased here.</p>
        {entries.map((c) => (
          <div key={c.id} className="d4-record-row" style={{ display: 'flex' }}>
            <span className="d4-record-state">{c.state}</span>
            <span style={{ flex: 1 }}>
              <span className="d4-row-name" style={{ display: 'block' }}>{c.name}</span>
              <span className="d4-row-sub" style={{ display: 'block' }}>{c.area}</span>
              <span className="d4-row-sub" style={{ display: 'block' }}>{c.eventDateLabel}. {c.firstSeenLabel || ''}</span>
              {c.latenessLine ? <span className="d4-row-sub" style={{ display: 'block' }}>{c.latenessLine}</span> : null}
              <span className="d4-row-sub" style={{ display: 'block' }}>{c.basisLine}</span>
              {c.correctionNote ? <span className="d4-correction" style={{ display: 'block' }}><strong>Correction: </strong>{c.correctionNote.text}</span> : null}
            </span>
          </div>
        ))}
        <p className="d4-small" style={{ marginTop: 16 }}><strong>Coming: </strong>{coming.length} item. Nearest: {coming[0]?.name}, {coming[0]?.eventDateLabel}.</p>
        <p className="d4-small"><strong>Closed: </strong>{closed.length} item in this set.</p>
      </div>
    );
  }
  function renderGuidesIndex() {
    return (
      <div>
        {content.guides.indexGroups.map((g) => (
          <section key={g.group} style={{ marginBottom: 24 }}>
            <p className="d4-section-label">{g.group}</p>
            {g.guides.map((gd) => (
              <button key={gd.id} type="button" className="d4-row" onClick={() => { if (gd.id.includes('new-resident')) navTo('guide'); }} style={gd.id.includes('new-resident') ? { background: 'var(--paper-canvas)', border: '1px solid var(--line-strong)', borderRadius: 8, padding: '12px' } : undefined}>
                <span className="d4-row-main"><span className="d4-row-name">{gd.title}{gd.id.includes('new-resident') ? ' · Featured for a first year household' : ''}</span><span className="d4-row-sub" style={{ display: 'block' }}>{gd.whoFor}</span><span className="d4-row-sub" style={{ display: 'block' }}>{gd.depth}</span><span className="d4-row-sub" style={{ display: 'block' }}>Checked {gd.checkedDate}{gd.stepCount ? ` · ${gd.stepCount} steps` : ''}</span></span>
                <span className="d4-row-chev" aria-hidden>›</span>
              </button>
            ))}
          </section>
        ))}
        <p className="d4-small d4-tert">No guide is added until it is maintained. The Maker Guide appears nowhere.</p>
      </div>
    );
  }
  function renderGuidePage() {
    const g = content.guides.featuredGuide;
    const step = g.steps[guideStep];
    const anchorForStep = (order: number): string | null => {
      if (order === 3) return 'dunwoody-library';
      if (order === 6) return 'brook-run-park';
      if (order === 5) return 'city-hall';
      return null;
    };
    return (
      <div>
        <p className="d4-body" style={{ marginTop: 0 }}><strong>Outcome: </strong>{g.outcomeLine}</p>
        <div className="d4-stepstrip" role="navigation" aria-label="Guide steps">
          {g.steps.map((s, i) => (
            <span key={s.order} style={{ display: 'contents' }}>
              <button type="button" className={`d4-stepdot${doneSteps.includes(i) ? ' d4-stepdot--done' : ''}`} aria-current={i === guideStep ? 'step' : undefined} aria-label={`Step ${s.order}: ${s.title}`} onClick={() => { setGuideStep(i); panToPlace(anchorForStep(s.order)); }}>{doneSteps.includes(i) ? '✓' : s.order}</button>
              {i < g.steps.length - 1 ? <span className={`d4-stepline${doneSteps.includes(i) ? ' d4-stepline--done' : ''}`} /> : null}
            </span>
          ))}
        </div>
        <div className="d4-hero" style={{ padding: 20 }}>
          <p className="d4-caption" style={{ margin: '0 0 6px' }}>Step {step.order} of {g.steps.length}</p>
          <p className="d4-h2">{step.title}</p>
          <p className="d4-body-long" style={{ margin: '10px 0 0' }}>{step.answer}</p>
          <p className="d4-body" style={{ margin: '10px 0 0', fontWeight: 600 }}>{step.action}</p>
          <p className="d4-small d4-tert" style={{ margin: '8px 0 0' }}>Checked {step.checkedDate}. {step.verificationStatus}.</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <button type="button" className="d4-btn-primary" onClick={() => { if (!doneSteps.includes(guideStep)) setDoneSteps((p) => [...p, guideStep]); if (guideStep < g.steps.length - 1) setGuideStep(guideStep + 1); }}>{guideStep === g.steps.length - 1 ? 'Mark done' : 'Done, next step'}</button>
            {anchorForStep(step.order) ? <button type="button" className="d4-btn-secondary" onClick={() => openPlace(anchorForStep(step.order)!)}>Open the place</button> : null}
            {step.order === 5 ? <button type="button" className="d4-btn-secondary" onClick={() => navTo('deadlines')}>Open Deadlines</button> : null}
          </div>
        </div>
        <p className="d4-section-label" style={{ marginTop: 20 }}>All steps</p>
        {g.steps.map((s, i) => (
          <button key={s.order} type="button" className="d4-row" onClick={() => setGuideStep(i)}>
            <span className="d4-row-days">{s.order}.</span>
            <span className="d4-row-main"><span className="d4-row-name">{s.title}</span><span className="d4-row-sub" style={{ display: 'block' }}>{doneSteps.includes(i) ? 'Done. ' : ''}{s.action}</span></span>
            <span className="d4-row-chev" aria-hidden>›</span>
          </button>
        ))}
        {doneSteps.length === g.steps.length ? <div className="d4-line" style={{ marginTop: 16 }}><strong>You are set up.</strong> Today is your daily habit from here. <button type="button" className="d4-btn-text" onClick={() => navTo('today')}>Open Today</button></div> : null}
        <div className="d4-line" style={{ marginTop: 12 }}><strong>Deadline in this guide: </strong>{content.today.deadlineWarningLine.text}</div>
      </div>
    );
  }
  function renderAsk() {
    return (
      <div>
        <div className="d4-ask-field">
          <input className="d4-ask-input" value={askDraft} onChange={(e) => { setAskDraft(e.target.value); setAskNoMatch(false); }} onKeyDown={(e) => { if (e.key === 'Enter') submitAsk(); }} placeholder="Ask about Dunwoody" aria-label="Ask about Dunwoody" />
          <button type="button" className="d4-btn-primary" onClick={submitAsk}>Ask</button>
        </div>
        {askNoMatch ? <p className="d4-line" role="status" style={{ marginTop: 12 }}>We could not source that in this set. Try one of the top questions below, or ask about tree removal, fences, or daycare waitlists.</p> : null}
        <p className="d4-small d4-muted">If we cannot source it, we will say so and tell you who can help.</p>
        <p className="d4-section-label" style={{ marginTop: 16 }}>Top questions, tap to answer</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {content.ask.map((a) => <button key={a.id} type="button" className="d4-chip" onClick={() => openAnswer(a.id)}>{a.question}</button>)}
        </div>
        <p className="d4-section-label" style={{ marginTop: 20 }}>Recent questions</p>
        {content.ask.map((a) => (
          <button key={a.id} type="button" className="d4-row" onClick={() => openAnswer(a.id)}><span className="d4-row-main"><span className="d4-row-name">{a.question}</span><span className="d4-row-sub" style={{ display: 'block' }}>{a.answerType === 'cited' ? 'Cited answer with receipt' : a.answerType === 'partial' ? 'Partial answer, limitation inside the answer' : 'No public source answer, contact as the action'}</span></span><span className="d4-row-chev" aria-hidden>›</span></button>
        ))}
      </div>
    );
  }
  function renderAnswer() {
    const a = selectedAsk;
    return (
      <div>
        <p className="d4-h1" style={{ lineHeight: '30px' }}>{a.plainAnswer}</p>
        {a.whatThisMeans ? <p className="d4-body-long" style={{ marginTop: 12 }}>{a.whatThisMeans}</p> : null}
        {a.gapStatement ? <div className="d4-line" style={{ marginTop: 12 }}>{a.gapStatement}</div> : null}
        {a.directContact ? <div className="d4-line" style={{ marginTop: 12 }}><strong>Contact: </strong>{a.directContact}</div> : null}
        {a.nearestSourceableFact ? <div className="d4-line" style={{ marginTop: 12 }}>{a.nearestSourceableFact} <button type="button" className="d4-btn-text" onClick={() => navTo('deadlines')}>Open Deadlines</button></div> : null}
        {a.receipt ? (
          <div style={{ marginTop: 12 }}>
            <button type="button" className="d4-btn-secondary" onClick={() => setShowReceipt((v) => !v)} aria-expanded={showReceipt}>{showReceipt ? 'Hide the source' : 'See the source'}</button>
            {showReceipt ? (
              <div className="d4-receipt">
                <p className="d4-h2" style={{ marginBottom: 8 }}>Receipt</p>
                <dl className="d4-deflist">
                  <div><dt>Source</dt><dd>{a.receipt.sourceName}</dd></div>
                  <div><dt>Owner</dt><dd>{a.receipt.owner}</dd></div>
                  <div><dt>Section</dt><dd>{a.receipt.exactSection}</dd></div>
                  <div><dt>Checked</dt><dd>{a.receipt.checkedDate}</dd></div>
                  <div><dt>Summary</dt><dd>{a.receipt.passageSummary}</dd></div>
                </dl>
                {a.receipt.officialLink ? <p className="d4-small" style={{ marginTop: 10 }}><a href={a.receipt.officialLink} target="_blank" rel="noreferrer" style={{ color: 'var(--action)', fontWeight: 600 }}>Official link</a></p> : null}
                {a.id === 'ask-tree-removal' ? <p className="d4-small" style={{ marginTop: 8 }}><button type="button" className="d4-btn-text" onClick={() => openPlace('dunwoody-nature-center')}>See the Nature Center place</button></p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
        <p className="d4-small d4-tert" style={{ marginTop: 16 }}>Checked Nov 28, 2026.{a.verificationLabel ? ` ${a.verificationLabel}` : ''} Status: {a.verificationStatus}.</p>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }} aria-label="Was this helpful">
          <button type="button" className="d4-btn-secondary" aria-label="Helpful">Helpful</button>
          <button type="button" className="d4-btn-secondary" aria-label="Not helpful">Not helpful</button>
          <button type="button" className="d4-btn-text" onClick={() => navTo('ask')}>Ask another question</button>
        </div>
      </div>
    );
  }

  function trayActionBar() {
    if (selectedPlace) {
      const label = selectedPlace.interiorCollapsed ? 'Call to confirm' : selectedPlace.id === 'city-hall' ? 'This week here' : 'Directions';
      return (<><button type="button" className="d4-btn-primary" onClick={() => { if (selectedPlace.phone) window.location.href = `tel:${selectedPlace.phone}`; }}>{selectedPlace.phone ? `${label}: ${selectedPlace.phone}` : label}</button><button type="button" className="d4-btn-secondary" onClick={() => navTo('week')}>This week here</button></>);
    }
    if (showList) return <button type="button" className="d4-btn-primary" onClick={() => { setShowList(false); setTrayH('closed'); }}>Back to the map</button>;
    switch (surface) {
      case 'today': return (<><div className="d4-ask-field" style={{ flex: 1, minWidth: 220 }}><input className="d4-ask-input" placeholder="Ask or search a place" aria-label="Ask or search a place" onFocus={() => navTo('ask')} readOnly /></div></>);
      case 'deadlines': return <button type="button" className="d4-btn-primary" onClick={() => panToPlace('city-hall')}>Register: School Choice</button>;
      case 'changes': return <button type="button" className="d4-btn-primary">Tip us</button>;
      case 'guide': return <button type="button" className="d4-btn-secondary" onClick={() => navTo('guides')}>All guides</button>;
      case 'answer': return selectedAsk.directContact ? <span className="d4-small" style={{ fontWeight: 600 }}>{selectedAsk.directContact}</span> : <button type="button" className="d4-btn-secondary" onClick={() => navTo('ask')}>Ask another question</button>;
      default: return null;
    }
  }

  const tt = trayTitle();
  const trayVariant = selectedPlace ? 'place' : showList ? 'list' : surface;
  const showMapOverlays = !selectedPlace && surface !== 'answer';
  const trayHidden = trayH === 'closed' && !selectedPlace;

  return (
    <div className="d4-root">
      {/* Desktop top bar */}
      <header className="d4-topbar">
        <button type="button" className="d4-topbar-brand" onClick={() => go('/')} aria-label="Back to the round index"><strong>The Atlas</strong><span>Dunwoody · Round index</span></button>
        <nav className="d4-topbar-tabs" aria-label="Surfaces">
          <button type="button" className="d4-topbar-tab" aria-current={isNavActive('today') ? 'page' : undefined} onClick={() => navTo('today')}>Today</button>
          <button type="button" className="d4-topbar-tab" aria-current={isNavActive('map') ? 'page' : undefined} onClick={() => navTo('map')}>Map</button>
          <button type="button" className="d4-topbar-tab" aria-current={isNavActive('week') ? 'page' : undefined} onClick={() => navTo('week')}>Week</button>
          <button type="button" className="d4-topbar-tab" aria-current={isNavActive('deadlines') ? 'page' : undefined} onClick={() => navTo('deadlines')}>Deadlines</button>
          <button type="button" className="d4-topbar-tab" aria-current={surface === 'changes' ? 'page' : undefined} onClick={() => navTo('changes')}>Changes</button>
          <button type="button" className="d4-topbar-tab" aria-current={surface === 'guides' || surface === 'guide' ? 'page' : undefined} onClick={() => navTo('guides')}>Guides</button>
        </nav>
        <div className="d4-topbar-ask"><div className="d4-ask-field"><input className="d4-ask-input" placeholder="Ask or search a place" aria-label="Ask or search a place" onFocus={() => navTo('ask')} readOnly /></div></div>
      </header>

      <button type="button" className="d4-brand-chip" onClick={() => go('/')}><strong>The Atlas</strong><span>Dunwoody · Tap for index</span></button>

      {/* Persistent map: mounted once, never unmounted */}
      <div className="d4-map-shell" aria-label="Map of Dunwoody, Mill Glen to Brook Run">
        <div ref={mapRef} className="d4-map-el" />
        {!mapReady ? <div className="d4-map-fallback">Loading the map of Dunwoody. District labels first, then pins in band order.</div> : null}
      </div>

      {showMapOverlays ? (
        <div className="d4-map-overlays">
          <div className="d4-chip-row" role="group" aria-label="Map layers">
            {['Parks & nature', 'Civic & library', 'Arts & culture', 'Changes'].map((c) => (
              <button key={c} type="button" className="d4-chip" aria-pressed={layers.includes(c)} onClick={() => toggleLayer(c)}>{layers.includes(c) ? '✓ ' : ''}{c}</button>
            ))}
          </div>
          <div className="d4-searchbar">
            <input className="d4-search-input" placeholder="Ask or search a place" aria-label="Ask or search a place" onFocus={() => navTo('ask')} readOnly />
          </div>
          <span className="d4-context-pill">Mill Glen to Brook Run · 9 places · 8 checked within cadence</span>
        </div>
      ) : null}
      {!showList && !selectedPlace ? <button type="button" className="d4-list-toggle" onClick={() => { setShowList(true); setTrayH('full'); }}>List</button> : null}

      {/* Tray: always mounted. On the phone a closed tray collapses to zero
          height and the Open tray button below brings it back; on desktop the
          closed tray is the persistent right pane and carries the surface
          content (for Map, the place list) instead of an empty panel. */}
      <section className={`d4-tray d4-tray--${trayH} d4-tray--${trayVariant}`} aria-label={tt.title}>
          <div className="d4-tray-handle-zone" onPointerDown={onHandlePointerDown} onPointerUp={onHandlePointerUp} role="button" tabIndex={0} aria-label="Drag or tap to resize the tray" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleTray(); } if (e.key === 'Escape') setTrayH('closed'); }}>
            <div className="d4-tray-handle" />
          </div>
          <div className="d4-tray-head">
            <div className="d4-tray-head-main">
              <p className="d4-tray-kicker">{tt.kicker}</p>
              <h1 className={`d4-tray-title ${tt.titleClass || ''}`}>{tt.title}</h1>
              {tt.sub ? <p className="d4-tray-sub">{tt.sub}</p> : null}
            </div>
            <button type="button" className="d4-tray-close" aria-label="Close tray" onClick={() => { if (selectedPlace) { setSelectedPlaceId(null); setTrayH(surface === 'map' ? 'closed' : 'glance'); } else if (showList) { setShowList(false); setTrayH('closed'); } else setTrayH('closed'); }}>×</button>
          </div>
          <div className="d4-tray-scroll d4-tray-scroll--fade">{renderTrayBody()}</div>
          <div className="d4-tray-actionbar">{trayActionBar()}</div>
      </section>
      {trayHidden ? (
        <button type="button" className="d4-list-toggle d4-open-tray" style={{ bottom: 'calc(64px + 64px)' }} onClick={() => setTrayH('glance')}>Open tray</button>
      ) : null}

      <nav className="d4-bottomnav" aria-label="Main">
        <button type="button" className="d4-navitem" aria-current={isNavActive('today') ? 'page' : undefined} onClick={() => navTo('today')}><span className="d4-navitem-icon" aria-hidden>◐</span>Today</button>
        <button type="button" className="d4-navitem" aria-current={isNavActive('map') ? 'page' : undefined} onClick={() => navTo('map')}><span className="d4-navitem-icon" aria-hidden>◎</span>Map</button>
        <button type="button" className="d4-navitem" aria-current={isNavActive('week') ? 'page' : undefined} onClick={() => navTo('week')}><span className="d4-navitem-icon" aria-hidden>▦</span>Week</button>
        <button type="button" className="d4-navitem" aria-current={isNavActive('deadlines') ? 'page' : undefined} onClick={() => navTo('deadlines')}><span className="d4-navitem-icon" aria-hidden>◷</span>Deadlines</button>
      </nav>
    </div>
  );
}
