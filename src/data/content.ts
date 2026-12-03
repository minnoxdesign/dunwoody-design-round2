// Dunwoody Project, Phase 4, Workstream 1: shared content set.
// This file is the single shared content source for all Phase 4 directions.
// Every direction imports this exact file. See CONTENT-MANIFEST.md for
// provenance, fixture labels, and gaps. No em dashes in copy strings.

export type VerificationStatus = "verified" | "evidenced";
export type CadenceClass = "Core" | "Useful-A" | "Useful-B" | "Long-tail-seasonal";
export type FreshnessState = "current" | "due" | "overdue" | "unknown";

export interface SourceRef {
  sourceId: string; // roster id from phase-3 source-tier-roster.csv, or a ledger id
  sourceName: string;
  owner: string;
  url: string | null;
}

export interface Honesty {
  checkedDate: string; // ISO date we checked the record
  checkedDateLine: string; // H5 words, exactly as rendered
  cadenceClass: CadenceClass;
  freshnessState: FreshnessState;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
}

export interface EventItem {
  id: string;
  name: string;
  dayLabel: string;
  date: string; // ISO date
  time: string | null; // null when the source states no time
  place: string;
  placeId: string | null;
  ageFit: string | null;
  registrationStatus: string;
  driveTime: string | null;
  sourceId: string;
  checkedDate: string;
  verificationStatus: VerificationStatus;
  note: string | null;
}

export interface NothingEntry {
  kind: "nothingScheduled" | "couldntCheck";
  text: string;
  nextOccurrence: string | null;
  action: string | null;
  checkedDate: string;
}

export interface DayGroup {
  dayLabel: string;
  date: string;
  events: EventItem[];
  nothing: NothingEntry | null;
}

export interface DeadlineItem {
  id: string;
  title: string;
  institution: string;
  whoFor: string;
  date: string; // ISO close date
  dateLabel: string;
  daysLeft: number; // computed from 2026-11-30
  status: "Open" | "Filling" | "Full" | "Waitlist" | "Closed";
  deadlineClass: string;
  action: string;
  nextWindowOrContact: string | null;
  firstVerifiedDate: string | null;
  fillsEarlyFlag: "verified" | "pattern" | null;
  sourceId: string;
  checkedDate: string;
  verificationStatus: VerificationStatus;
  note: string | null;
}

export interface InteriorZone {
  label: string;
  detail: string;
}

export interface PlaceItem {
  id: string;
  livedName: string;
  officialName: string;
  placeClass: string;
  address: string;
  jurisdiction: string;
  isRing: boolean;
  scopeLine: string | null; // ring places only
  statusLine: string; // H6 words
  statusKind: "computed-known" | "honest-unknown" | "standing";
  phone: string | null;
  mentalModelDetails: { text: string; verificationStatus: VerificationStatus; basis: string }[];
  interiorZones: InteriorZone[];
  interiorCollapsed: boolean;
  standingTable: { label: string; value: string }[] | null;
  standingTableNote: string | null;
  gapField: { label: string; gapText: string; contactText: string } | null;
  lat: number | null;
  lng: number | null;
  coordinateBasis: string | null;
  schematicHint: { x: number; y: number } | null;
  honesty: Honesty;
  testFixture: string | null;
}

export interface ChangeEntry {
  id: string;
  state: "Opened" | "Coming" | "Closed" | "Corrected";
  name: string;
  area: string;
  eventDate: string | null;
  eventDateLabel: string;
  firstSeenDate: string | null;
  firstSeenLabel: string | null; // H9 wording where the source is undateable
  verifiedDate: string;
  latenessLine: string | null;
  basisLine: string;
  correctionNote: { date: string; text: string } | null;
  sourceId: string;
  checkedDate: string;
  verificationStatus: VerificationStatus;
}

export interface AskAnswer {
  id: string;
  question: string;
  answerType: "cited" | "partial" | "no-public-source";
  plainAnswer: string;
  whatThisMeans: string | null;
  receipt: {
    sourceName: string;
    owner: string;
    exactSection: string;
    checkedDate: string;
    sourcePublishedDate: string | null;
    passageSummary: string; // paraphrase, labeled as a summary, never a quote
    officialLink: string | null;
  } | null;
  gapStatement: string | null;
  directContact: string | null;
  nearestSourceableFact: string | null;
  verificationStatus: VerificationStatus;
  verificationLabel: string | null;
  correctionOutcomeExample: string | null;
}

export const content = {
  meta: {
    editionDate: "2026-11-30",
    editionDateLabel: "Monday, November 30, 2026",
    weekRangeLabel: "This week, Nov 30 to Dec 6",
    // No Nov 30 morning check time is supportable from the project record,
    // so there is no sourcesCheckedTime. This stamp says what actually happened.
    sourcesCheckedTime: null as string | null,
    assemblyStamp:
      "Assembled Nov 30, 2026 from sources checked Nov 28, 2026, plus Nov 30, 2026 web lookups for weather and the City Council listing.",
    scopeLineToday: "Today covers Dunwoody core sources only.",
    feelingTarget:
      "A small-town paper for a city that acts like a neighborhood, warm, plain-spoken, fresh every morning.",
  },

  today: {
    weather: {
      line: "Partly cloudy today, high 56, low 38. No weather alerts shown for Dunwoody.",
      basis:
        "Dunwoody daily summary retrieved Nov 30, 2026: high 56 F, low 38 F, partly cloudy, rain 0 percent, no alerts issued for this locale. A direct National Weather Service forecast for Nov 30 was not retrieved in this assembly, so this line is evidenced, not verified.",
      sourceId: "WEB-LOOKUP-2026-11-30-WEATHERCOM",
      checkedDate: "2026-11-30",
      verificationStatus: "evidenced" as VerificationStatus,
    },
    disruptionGroup: [
      {
        kind: "confirmed-negative" as const,
        text: "Trash and recycling are back on the normal weekly schedule today. The Thanksgiving shift ended Friday.",
        sourceId: "DUN-015",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced" as VerificationStatus,
      },
      {
        kind: "couldnt-check" as const,
        text: "Road work for today could not be checked in the sources assembled for this edition.",
        nextOccurrence: null,
        action: "Check the City of Dunwoody site for road notices before you drive.",
        sourceId: "PHASE0-TODAY-SEC3C",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced" as VerificationStatus,
      },
    ],
    shortlist: [
      {
        id: "evt-2026-11-30-council",
        name: "Dunwoody City Council Meeting",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: "6:00 PM",
        place: "Dunwoody City Hall",
        placeId: "city-hall",
        ageFit: "Adults",
        registrationStatus: "Open to the public",
        driveTime: null,
        sourceId: "DUN-SRC-322",
        checkedDate: "2026-11-30",
        verificationStatus: "verified",
        note: "City calendar listing for Nov 30, 2026, 6:00 PM, at 4800 Ashford Dunwoody Road. Agenda items reported Nov 26 include a design contract for the Ashford Dunwoody Road path.",
      },
      {
        id: "evt-2026-11-30-library-art-exhibit",
        name: "Art Exhibit at Dunwoody Library",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: null,
        place: "Dunwoody Library",
        placeId: "dunwoody-library",
        ageFit: null,
        registrationStatus: "No registration stated",
        driveTime: null,
        sourceId: "DUN-SRC-021",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced",
        note: "The library events system listed an art exhibit at the Dunwoody branch from Monday, Nov 30. No start time was stated in the source read. Library hours today: 10 AM to 8 PM.",
      },
      {
        id: "evt-2026-11-30-family-storytime",
        name: "Family Storytime",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: "11:00 AM",
        place: "Dunwoody Library",
        placeId: "dunwoody-library",
        ageFit: "Young children and caregivers",
        registrationStatus: "Registration required. Sessions fill.",
        driveTime: null,
        sourceId: "DUN-031",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced",
        note: "Standing Monday 11 AM pattern from the library events system. The pattern is evidenced; this specific date was not separately read in the Nov 28 assembly.",
      },
    ] as EventItem[],
    notYetLine: {
      text: "Brook Run Holiday Lights. Not yet, opens Dec 1.",
      opensLabel: "Season opening Tuesday, Dec 1, 4:00 to 7:00 PM, then nightly Dec 2 to 31.",
      sourceId: "DUN-039",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced" as VerificationStatus,
    },
    deadlineWarningLine: {
      text: "School Choice applications close Friday, Dec 11. 11 days left.",
      deadlineId: "dcsd-school-choice",
      sourceId: "DUN-SRC-401",
      checkedDate: "2026-11-28",
      verificationStatus: "verified" as VerificationStatus,
    },
    changesLine: null as string | null, // No area change met the threshold for Nov 30. See manifest.
    fullDayList: [
      {
        id: "evt-2026-11-30-council-full",
        name: "Dunwoody City Council Meeting",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: "6:00 PM",
        place: "Dunwoody City Hall",
        placeId: "city-hall",
        ageFit: "Adults",
        registrationStatus: "Open to the public",
        driveTime: null,
        sourceId: "DUN-SRC-322",
        checkedDate: "2026-11-30",
        verificationStatus: "verified",
        note: null,
      },
      {
        id: "evt-2026-11-30-library-art-exhibit-full",
        name: "Art Exhibit at Dunwoody Library",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: null,
        place: "Dunwoody Library",
        placeId: "dunwoody-library",
        ageFit: null,
        registrationStatus: "No registration stated",
        driveTime: null,
        sourceId: "DUN-SRC-021",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced",
        note: "Library open today 10 AM to 8 PM.",
      },
      {
        id: "evt-2026-11-30-family-storytime-full",
        name: "Family Storytime",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: "11:00 AM",
        place: "Dunwoody Library",
        placeId: "dunwoody-library",
        ageFit: "Young children and caregivers",
        registrationStatus: "Registration required. Sessions fill.",
        driveTime: null,
        sourceId: "DUN-031",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced",
        note: null,
      },
      {
        id: "evt-2026-11-30-nature-center-grounds",
        name: "Dunwoody Nature Center grounds open",
        dayLabel: "Monday, Nov 30",
        date: "2026-11-30",
        time: null,
        place: "Dunwoody Nature Center",
        placeId: "dunwoody-nature-center",
        ageFit: "All ages",
        registrationStatus: "No registration. Free.",
        driveTime: null,
        sourceId: "DUN-023",
        checkedDate: "2026-11-28",
        verificationStatus: "verified",
        note: "Grounds open sunrise to sunset, seven days a week, no admission fee. No program for today was posted in the sources checked. See the couldnt-check entry in patterns.",
      },
    ] as EventItem[],
    tomorrowPreview: [
      {
        id: "evt-2026-12-01-holiday-lights-opening",
        name: "Holiday Lights Season Opening",
        dayLabel: "Tuesday, Dec 1",
        date: "2026-12-01",
        time: "4:00 to 7:00 PM",
        place: "Brook Run Park",
        placeId: "brook-run-park",
        ageFit: "All ages",
        registrationStatus: "No registration stated",
        driveTime: null,
        sourceId: "DUN-039",
        checkedDate: "2026-11-28",
        verificationStatus: "evidenced",
        note: "Then nightly Dec 2 to 31. Light count is not settled in the sources, so no count is stated.",
      },
      {
        id: "evt-2026-12-01-letters-to-santa",
        name: "Letters to Santa and Seniors Begin",
        dayLabel: "Tuesday, Dec 1",
        date: "2026-12-01",
        time: null,
        place: "City of Dunwoody",
        placeId: null,
        ageFit: "Children and seniors",
        registrationStatus: "No registration stated",
        driveTime: null,
        sourceId: "PHASE0-TODAY-SEC3A",
        checkedDate: "2026-11-28",
        verificationStatus: "verified",
        note: "Listed on the City of Dunwoody calendar for Dec 1 in the Nov 28 assembly. No time or place detail was stated in the listing read.",
      },
    ] as EventItem[],
  },

  week: {
    rangeLabel: "Nov 30 to Dec 6, 2026",
    checkedDate: "2026-11-28",
    // Day groups: eventIds point at the canonical week event list below.
    // Directions group the events by date; no event is duplicated.
    days: [
      { dayLabel: "Monday, Nov 30", date: "2026-11-30", eventIds: ["w-11-30-council", "w-11-30-art-exhibit", "w-11-30-storytime"], nothingId: null },
      { dayLabel: "Tuesday, Dec 1", date: "2026-12-01", eventIds: ["w-12-01-holiday-lights-opening", "w-12-01-letters", "w-12-01-spruill-fair"], nothingId: null },
      { dayLabel: "Wednesday, Dec 2", date: "2026-12-02", eventIds: ["w-12-02-stjude-penance", "w-12-02-holiday-lights", "w-12-02-spruill-fair"], nothingId: null },
      { dayLabel: "Thursday, Dec 3", date: "2026-12-03", eventIds: ["w-12-03-holiday-lights", "w-12-03-spruill-fair"], nothingId: "week-daynothing-2026-12-03" },
      { dayLabel: "Friday, Dec 4", date: "2026-12-04", eventIds: ["w-12-04-members-weekend", "w-12-04-holiday-lights"], nothingId: null },
      { dayLabel: "Saturday, Dec 5", date: "2026-12-05", eventIds: ["w-12-05-farmers-market", "w-12-05-snowflake", "w-12-05-wonderettes", "w-12-05-spruill-fair", "w-12-05-holiday-lights"], nothingId: null },
      { dayLabel: "Sunday, Dec 6", date: "2026-12-06", eventIds: ["w-12-06-spruill-fair", "w-12-06-holiday-lights", "w-12-06-ola-mass"], nothingId: "week-daynothing-2026-12-06-library" },
    ] as { dayLabel: string; date: string; eventIds: string[]; nothingId: string | null }[],
    // Canonical week event list. Day groups above reference it by id.
    events: [
      {
        id: "w-11-30-council", name: "Dunwoody City Council Meeting", dayLabel: "Monday, Nov 30", date: "2026-11-30", time: "6:00 PM", place: "Dunwoody City Hall", placeId: "city-hall", ageFit: "Adults", registrationStatus: "Open to the public", driveTime: null, sourceId: "DUN-SRC-322", checkedDate: "2026-11-30", verificationStatus: "verified", note: null,
      },
      {
        id: "w-11-30-art-exhibit", name: "Art Exhibit at Dunwoody Library", dayLabel: "Monday, Nov 30", date: "2026-11-30", time: null, place: "Dunwoody Library", placeId: "dunwoody-library", ageFit: null, registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-SRC-021", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Runs from Nov 30 in the library events system. No time stated.",
      },
      {
        id: "w-11-30-storytime", name: "Family Storytime", dayLabel: "Monday, Nov 30", date: "2026-11-30", time: "11:00 AM", place: "Dunwoody Library", placeId: "dunwoody-library", ageFit: "Young children and caregivers", registrationStatus: "Registration required. Sessions fill.", driveTime: null, sourceId: "DUN-031", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Standing Monday pattern, evidenced.",
      },
      {
        id: "w-12-01-holiday-lights-opening", name: "Holiday Lights Season Opening", dayLabel: "Tuesday, Dec 1", date: "2026-12-01", time: "4:00 to 7:00 PM", place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Then nightly Dec 2 to 31.",
      },
      {
        id: "w-12-01-letters", name: "Letters to Santa and Seniors Begin", dayLabel: "Tuesday, Dec 1", date: "2026-12-01", time: null, place: "City of Dunwoody", placeId: null, ageFit: "Children and seniors", registrationStatus: "No registration stated", driveTime: null, sourceId: "PHASE0-TODAY-SEC3A", checkedDate: "2026-11-28", verificationStatus: "verified", note: null,
      },
      {
        id: "w-12-01-spruill-fair", name: "Spruill Gallery Holiday Art Fair", dayLabel: "Tuesday, Dec 1", date: "2026-12-01", time: "10:00 AM to 6:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Runs Nov 13 to Dec 23. Tuesday to Saturday 10 AM to 6 PM, Sunday 12 to 5 PM, Monday closed, in November hours published by Spruill.",
      },
      {
        id: "w-12-02-stjude-penance", name: "Family Pizza and Penance, Advent Penance Evening", dayLabel: "Wednesday, Dec 2", date: "2026-12-02", time: null, place: "St. Jude the Apostle, Sandy Springs", placeId: "st-jude-the-apostle", ageFit: "Parish families", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-SRC-261", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Listed as the next upcoming event on the parish homepage read Nov 28. No time was stated in the text read.",
      },
      {
        id: "w-12-02-holiday-lights", name: "Holiday Lights at Brook Run Park", dayLabel: "Wednesday, Dec 2", date: "2026-12-02", time: null, place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Nightly Dec 2 to 31. No nightly hours were stated in the sources read, so no time is shown.",
      },
      {
        id: "w-12-02-spruill-fair", name: "Spruill Gallery Holiday Art Fair", dayLabel: "Wednesday, Dec 2", date: "2026-12-02", time: "10:00 AM to 6:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "w-12-03-holiday-lights", name: "Holiday Lights at Brook Run Park", dayLabel: "Thursday, Dec 3", date: "2026-12-03", time: null, place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Nightly Dec 2 to 31.",
      },
      {
        id: "w-12-03-spruill-fair", name: "Spruill Gallery Holiday Art Fair", dayLabel: "Thursday, Dec 3", date: "2026-12-03", time: "10:00 AM to 6:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "w-12-04-members-weekend", name: "Spruill Members Weekend at the Holiday Art Fair begins", dayLabel: "Friday, Dec 4", date: "2026-12-04", time: null, place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "Spruill members", registrationStatus: "Members event. No registration stated.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Spruill listed Members Weekend as Dec 4 to 6 in the Nov 28 assembly. No hours were stated for the weekend itself.",
      },
      {
        id: "w-12-04-holiday-lights", name: "Holiday Lights at Brook Run Park", dayLabel: "Friday, Dec 4", date: "2026-12-04", time: null, place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "w-12-05-farmers-market", name: "DHA Farmers Market, Holiday Market day", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: "9:00 AM to 12:00 PM", place: "Brook Run Park, front entrance across from the playground", placeId: "dha-farmers-market-site", ageFit: "All ages", registrationStatus: "No registration. Open to the public.", driveTime: null, sourceId: "DUN-SRC-083", checkedDate: "2026-11-28", verificationStatus: "verified", note: "The market site lists Holiday Markets for local artisans on December 5, 12, and 19. Season runs Jan 17 to Dec 19, 2026, Saturdays 9 AM to 12 PM.",
      },
      {
        id: "w-12-05-snowflake", name: "Weave a Festive Snowflake", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: "1:00 to 3:00 PM", place: "Dunwoody Library", placeId: "dunwoody-library", ageFit: null, registrationStatus: "Full", driveTime: null, sourceId: "DUN-SRC-021", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Listed as full in the library events system read Nov 28. Shown in Week for honesty; it is filtered out of the Friday Edition because it is full.",
      },
      {
        id: "w-12-05-wonderettes", name: "The Winter Wonderettes opens", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: null, place: "Stage Door Theatre, 5339 Chamblee Dunwoody Road", placeId: null, ageFit: null, registrationStatus: "No registration status stated", driveTime: null, sourceId: "PHASE0-TODAY-SEC7", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Opens Dec 5 and runs Dec 5 to 20, 2026, per the City calendar in the Nov 28 assembly. No performance time was stated in the source read.",
      },
      {
        id: "w-12-05-spruill-fair", name: "Spruill Gallery Holiday Art Fair, Members Weekend", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: "10:00 AM to 6:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Saturday hours from Spruill November hours. Members Weekend runs Dec 4 to 6.",
      },
      {
        id: "w-12-05-holiday-lights", name: "Holiday Lights at Brook Run Park", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: null, place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "w-12-06-spruill-fair", name: "Spruill Gallery Holiday Art Fair, Members Weekend", dayLabel: "Sunday, Dec 6", date: "2026-12-06", time: "12:00 to 5:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "Sunday hours from Spruill November hours. Members Weekend ends Dec 6.",
      },
      {
        id: "w-12-06-holiday-lights", name: "Holiday Lights at Brook Run Park", dayLabel: "Sunday, Dec 6", date: "2026-12-06", time: null, place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "w-12-06-ola-mass", name: "Sunday Mass at Our Lady of the Assumption", dayLabel: "Sunday, Dec 6", date: "2026-12-06", time: "9:00 AM", place: "Our Lady of the Assumption, Brookhaven", placeId: null, ageFit: "All ages", registrationStatus: "No registration", driveTime: null, sourceId: "DUN-058", checkedDate: "2026-11-28", verificationStatus: "verified", note: "One of the Sunday times on the parish Mass times page read Nov 28: 7:30 AM, 9:00 AM, 11:30 AM, and 5:30 PM in English, plus Indonesian and Spanish Masses. Ring place, in Brookhaven, not Dunwoody.",
      },
    ] as EventItem[],
    dayNothings: [
      {
        id: "week-daynothing-2026-12-03",
        dayLabel: "Thursday, Dec 3",
        date: "2026-12-03",
        kind: "nothingScheduled" as const,
        text: "Nothing else scheduled in the core sources checked for Thursday. The two listings above are the day.",
        nextOccurrence: "Next market day: DHA Farmers Market, Saturday, Dec 5, 9 AM to 12 PM.",
        action: null,
        checkedDate: "2026-11-28",
      },
      {
        id: "week-daynothing-2026-12-06-library",
        dayLabel: "Sunday, Dec 6",
        date: "2026-12-06",
        kind: "nothingScheduled" as const,
        text: "Nothing at Dunwoody Library on Sunday. The library is closed on Sundays.",
        nextOccurrence: "Next opening: Monday, Dec 7, 10 AM to 8 PM, from the standing branch hours.",
        action: "See the library place page for branch hours.",
        checkedDate: "2026-11-28",
      },
    ] as (NothingEntry & { id: string; dayLabel: string; date: string })[],
  },

  fridayEdition: {
    headline: "This weekend, for your family",
    assembledAtLabel: "Assembled from the Week list checked Nov 28, 2026.",
    saturday: [
      {
        id: "f-sat-market", name: "DHA Farmers Market, Holiday Market day", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: "9:00 AM to 12:00 PM", place: "Brook Run Park, front entrance across from the playground", placeId: "dha-farmers-market-site", ageFit: "All ages", registrationStatus: "No registration. Open to the public.", driveTime: null, sourceId: "DUN-SRC-083", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Pairs with the Brook Run playground in one trip.",
      },
      {
        id: "f-sat-spruill", name: "Spruill Gallery Holiday Art Fair, Members Weekend", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: "10:00 AM to 6:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "f-sat-wonderettes", name: "The Winter Wonderettes opens", dayLabel: "Saturday, Dec 5", date: "2026-12-05", time: null, place: "Stage Door Theatre, 5339 Chamblee Dunwoody Road", placeId: null, ageFit: null, registrationStatus: "No registration status stated", driveTime: null, sourceId: "PHASE0-TODAY-SEC7", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Runs Dec 5 to 20. No performance time was stated in the source read, so check the theatre before you go.",
      },
    ] as EventItem[],
    sunday: [
      {
        id: "f-sun-spruill", name: "Spruill Gallery Holiday Art Fair, Members Weekend", dayLabel: "Sunday, Dec 6", date: "2026-12-06", time: "12:00 to 5:00 PM", place: "Spruill Gallery", placeId: "spruill-gallery", ageFit: "All ages", registrationStatus: "No registration. Free to browse.", driveTime: null, sourceId: "DUN-SRC-061", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "f-sun-lights", name: "Holiday Lights at Brook Run Park", dayLabel: "Sunday, Dec 6", date: "2026-12-06", time: null, place: "Brook Run Park", placeId: "brook-run-park", ageFit: "All ages", registrationStatus: "No registration stated", driveTime: null, sourceId: "DUN-039", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: null,
      },
      {
        id: "f-sun-ola-mass", name: "Sunday Mass at Our Lady of the Assumption", dayLabel: "Sunday, Dec 6", date: "2026-12-06", time: "9:00 AM", place: "Our Lady of the Assumption, Brookhaven", placeId: null, ageFit: "All ages", registrationStatus: "No registration", driveTime: null, sourceId: "DUN-058", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Ring place, in Brookhaven. Other Sunday times are on the parish page.",
      },
    ] as EventItem[],
    excludedForFit: [
      {
        name: "Weave a Festive Snowflake, Dunwoody Library, Saturday, Dec 5, 1 to 3 PM",
        reason: "Left out of this edition because it is listed as Full. It stays in the Week list and in Deadlines as the Full example.",
      },
    ],
    prepLine: {
      text: "Plan ahead: School Choice applications close Friday, Dec 11. 11 days left from Monday, Nov 30.",
      deadlineId: "dcsd-school-choice",
      sourceId: "DUN-SRC-401",
      checkedDate: "2026-11-28",
      verificationStatus: "verified" as VerificationStatus,
    },
    weatherFallbackLine: {
      text: "If weather turns, the indoor option is the Spruill Gallery Holiday Art Fair, Saturday 10 AM to 6 PM and Sunday 12 to 5 PM.",
      basis:
        "Basis: the fair is a gallery event at Spruill Gallery, 4681 Ashford Dunwoody Road, running Nov 13 to Dec 23, with those weekend hours in Spruill published hours. No weekend forecast was sourced for Dec 5 to 6 in this assembly, so this line is a conditional fallback, not a forecast.",
      sourceId: "DUN-SRC-061",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced" as VerificationStatus,
    },
  },

  deadlines: {
    scopeLine: "Deadlines for your household. Core sources plus the named private admissions sources in the census. This list never claims to be all deadlines in Dunwoody.",
    heroId: "dcsd-school-choice",
    items: [
      {
        id: "dcsd-school-choice", title: "School Choice applications, 2027 to 28", institution: "DeKalb County School District", whoFor: "Public school families choosing a School Choice program", date: "2026-12-11", dateLabel: "Friday, Dec 11, 2026", daysLeft: 11, status: "Open", deadlineClass: "school-choice", action: "Apply through the district School Choice portal", nextWindowOrContact: "Late enrollment and rolling lottery run Mar 1 to Jul 15, per the district pages in the census.", firstVerifiedDate: "2026-11-28", fillsEarlyFlag: null, sourceId: "DUN-SRC-401", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Open enrollment ran Oct 1 to Dec 11, 2026. Lottery notification Feb 5, per district pages.",
      },
      {
        id: "library-snowflake-full", title: "Weave a Festive Snowflake registration", institution: "DeKalb County Public Library, Dunwoody branch", whoFor: "Library program registrants", date: "2026-12-05", dateLabel: "Saturday, Dec 5, 2026", daysLeft: 5, status: "Full", deadlineClass: "event-registration", action: "Call the branch to ask about openings or the next library craft program", nextWindowOrContact: "Dunwoody Library, 770-512-4640. No next window was stated in the listing read.", firstVerifiedDate: "2026-11-28", fillsEarlyFlag: null, sourceId: "DUN-SRC-021", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "This is an event registration, not an admissions deadline. It is the Full hard-state example: the row names a contact because no next window is published.",
      },
      {
        id: "marist-admissions", title: "Admissions application deadline", institution: "Marist School", whoFor: "Families applying to Marist", date: "2027-01-22", dateLabel: "Friday, Jan 22, 2027", daysLeft: 53, status: "Open", deadlineClass: "private-admissions", action: "Apply through the Marist admissions page", nextWindowOrContact: null, firstVerifiedDate: "2026-11-28", fillsEarlyFlag: null, sourceId: "DUN-SRC-423", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Date as published in the census schools file and the PRD deadlines list.",
      },
      {
        id: "ola-admissions", title: "Admissions application deadline", institution: "Our Lady of the Assumption Catholic School", whoFor: "Families applying to OLA School", date: "2027-01-31", dateLabel: "Sunday, Jan 31, 2027", daysLeft: 62, status: "Open", deadlineClass: "private-admissions", action: "Apply through the OLA School admissions dates page", nextWindowOrContact: null, firstVerifiedDate: "2026-11-28", fillsEarlyFlag: null, sourceId: "DUN-SRC-428", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Ring school, in Brookhaven.",
      },
      {
        id: "stjude-admissions", title: "Admissions application deadline", institution: "Saint Jude the Apostle Catholic School", whoFor: "Families applying to St. Jude School", date: "2027-02-08", dateLabel: "Monday, Feb 8, 2027", daysLeft: 70, status: "Open", deadlineClass: "private-admissions", action: "Apply through the St. Jude School admissions page", nextWindowOrContact: null, firstVerifiedDate: "2026-11-28", fillsEarlyFlag: null, sourceId: "DUN-SRC-435", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Ring school, in Sandy Springs.",
      },
      {
        id: "epstein-admissions", title: "Admissions application deadline", institution: "The Epstein School", whoFor: "Families applying to Epstein", date: "2027-02-14", dateLabel: "Sunday, Feb 14, 2027", daysLeft: 76, status: "Open", deadlineClass: "private-admissions", action: "Apply through the Epstein admissions page", nextWindowOrContact: null, firstVerifiedDate: "2026-11-28", fillsEarlyFlag: null, sourceId: "DUN-SRC-442", checkedDate: "2026-11-28", verificationStatus: "verified", note: "Ring school, in Sandy Springs.",
      },
      {
        id: "stpius-aid", title: "Financial aid application date", institution: "St. Pius X Catholic High School", whoFor: "Families applying for aid at St. Pius X", date: "2027-03-01", dateLabel: "Monday, Mar 1, 2027", daysLeft: 91, status: "Open", deadlineClass: "private-aid", action: "Apply through the St. Pius X admissions page", nextWindowOrContact: null, firstVerifiedDate: "2026-11-28", fillsEarlyFlag: "pattern", sourceId: "DUN-SRC-439", checkedDate: "2026-11-28", verificationStatus: "evidenced", note: "The PRD carries this as the Mar 1, 2027 pattern date. It is labeled pattern here, not a freshly confirmed cliff, until the school current publication is re-read.",
      },
    ] as DeadlineItem[],
  },

  mapPlaces: [
    {
      id: "mill-glen-club",
      livedName: "Mill Glen Club",
      officialName: "Mill Glen Swim & Tennis Club",
      placeClass: "Clubs",
      address: "5565 Mill Trace Drive, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Standing facts below. Member events are members only.",
      statusKind: "standing",
      phone: null,
      mentalModelDetails: [
        { text: "The club grounds sit behind the Mill Gate houses. A private rear gate from a Mill Gate backyard into the club grounds is described in the house listing.", verificationStatus: "evidenced", basis: "Listing claim, carried as evidenced until field-verified. Source: community deep dive reading of the 5588 Mill Gate Court listing, Nov 2026." },
        { text: "Pool, playground, and tennis courts are one grounds, reached from Mill Trace Drive for members and guests.", verificationStatus: "verified", basis: "Club general information page read Nov 28, 2026." },
      ],
      interiorZones: [
        { label: "Pool", detail: "5-lane pool" },
        { label: "Playground and clubhouse", detail: "Playground, large gazebo, 2-story clubhouse" },
        { label: "Tennis courts", detail: "4 courts, 2 lighted" },
      ],
      interiorCollapsed: false,
      standingTable: [
        { label: "Membership open to", value: "Mill Glen subdivision residents and homeowners in the surrounding area" },
        { label: "Full membership dues", value: "$850 per year" },
        { label: "Senior membership dues", value: "$425 per year" },
        { label: "Renewals due", value: "Feb 1 each year" },
        { label: "Certificate of Membership", value: "$1,350, payable within 30 days of election" },
        { label: "Swim team", value: "Mill Glen Marlins, Atlanta Swim Association" },
      ],
      standingTableNote: "Standing facts. Checked Nov 2026. Checked monthly.",
      gapField: { label: "Member events calendar", gapText: "There is no public calendar for Mill Glen Club member events. The club shares it with members only.", contactText: "Contact the club through millglen.org." },
      lat: 33.964852, lng: -84.330411,
      coordinateBasis: "Places listing for Mill Glen Swim & Tennis Club, millglen.org, retrieved Nov 30, 2026: exact location 33.964852, -84.330411.",
      schematicHint: { x: 62, y: 18 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Useful-A", freshnessState: "current", verificationStatus: "verified", verificationNote: null },
      testFixture: null,
    },
    {
      id: "brook-run-park",
      livedName: "Brook Run Park",
      officialName: "Brook Run Park",
      placeClass: "Parks & nature",
      address: "4770 N. Peachtree Road, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Open today. Dog park 7 AM to sunset. Skate park 7 AM to 9 PM today.",
      statusKind: "computed-known",
      phone: null,
      mentalModelDetails: [
        { text: "The farmers market sets up at the front entrance, across from the playground, so the market and the playground are one trip.", verificationStatus: "verified", basis: "Discover Dunwoody market guide and City park page read Nov 28, 2026." },
        { text: "Trail length is carried with its conflict: the City page calls it a 2-mile loop in one place and a 1.8-mile Brook Run segment in another. Use 1.8 miles for the loop.", verificationStatus: "verified", basis: "Ledger DUN-020, both wordings on the same City page." },
      ],
      interiorZones: [
        { label: "Playground", detail: "Large playground near the front entrance" },
        { label: "Market ground", detail: "Front entrance, across from the playground. Saturdays 9 AM to 12 PM." },
        { label: "Dog park and skate park", detail: "Dog park 7 AM to sunset. Skate park 7 AM to 9 PM Sun to Thu, 7 AM to 10 PM Fri to Sat. Helmets required." },
      ],
      interiorCollapsed: false,
      standingTable: null,
      standingTableNote: null,
      gapField: null,
      lat: 33.933314, lng: -84.300017,
      coordinateBasis: "Places listing for Brook Run Park, dunwoodyga.gov, retrieved Nov 30, 2026: exact location 33.933314, -84.300017. Other listings vary by sub-area of the 110-acre park.",
      schematicHint: { x: 78, y: 62 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Core", freshnessState: "current", verificationStatus: "verified", verificationNote: "110 acres, Dunwoody largest park, per City park page, Ledger DUN-019." },
      testFixture: null,
    },
    {
      id: "dha-farmers-market-site",
      livedName: "DHA Farmers Market",
      officialName: "DHA Farmers Market, Dunwoody Homeowners Association",
      placeClass: "Makers & food",
      address: "Brook Run Park, 4770 N. Peachtree Road, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Next market: Saturday, Dec 5, 9 AM to 12 PM. Holiday Market day.",
      statusKind: "computed-known",
      phone: null,
      mentalModelDetails: [
        { text: "Front entrance of Brook Run Park, across from the playground.", verificationStatus: "verified", basis: "Discover Dunwoody market guide, Nov 28, 2026." },
        { text: "Weekly vendor lineups are not published in this content set. The market points readers to its Facebook page for the current Saturday list.", verificationStatus: "verified", basis: "Nov 28 assembly: no Nov 28 vendor list was read from an official page, so none is published." },
      ],
      interiorZones: [
        { label: "Market ground", detail: "Front entrance, across from the playground" },
      ],
      interiorCollapsed: false,
      standingTable: [
        { label: "Day and hours", value: "Saturdays, 9 AM to 12 PM" },
        { label: "2026 season", value: "Jan 17 to Dec 19, 2026. Closed Apr 25 and Jul 4 only, per the market site." },
        { label: "Holiday Markets", value: "Dec 5, 12, and 19, 2026" },
      ],
      standingTableNote: "Standing facts. Checked Nov 28, 2026.",
      gapField: null,
      lat: 33.933314, lng: -84.300017,
      coordinateBasis: "Same park entrance coordinates as Brook Run Park listing above. The market is a sub-place of Brook Run Park.",
      schematicHint: { x: 76, y: 58 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Core", freshnessState: "current", verificationStatus: "verified", verificationNote: null },
      testFixture: null,
    },
    {
      id: "dunwoody-nature-center",
      livedName: "Dunwoody Nature Center",
      officialName: "Dunwoody Nature Center, in Dunwoody Park",
      placeClass: "Parks & nature",
      address: "5343 Roberts Drive, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Grounds open today, sunrise to sunset. Free. Todays programs are not confirmed here.",
      statusKind: "computed-known",
      phone: "770-394-3322",
      mentalModelDetails: [
        { text: "22 acres of forest, playground, and trails in Dunwoody Park. Free and open to the public year-round.", verificationStatus: "verified", basis: "Nature Center own site, Ledger DUN-023." },
        { text: "The playscape is the family draw inside the grounds. A toddler and big-kid split is a Layer 3 detail to field-verify before it is drawn as fact.", verificationStatus: "evidenced", basis: "Persona and map grammar name the split as the detail residents want. It is not stated as a verified split in the ledger, so it is carried here as evidenced, not drawn as settled." },
      ],
      interiorZones: [
        { label: "Grounds and trails", detail: "22 acres, open sunrise to sunset" },
        { label: "Playscape", detail: "Playground inside the grounds" },
      ],
      interiorCollapsed: false,
      standingTable: null,
      standingTableNote: null,
      gapField: null,
      lat: 33.956655, lng: -84.332996,
      coordinateBasis: "Places listing for Dunwoody Nature Center, dunwoodynature.org, retrieved Nov 30, 2026: exact location 33.956655, -84.332996.",
      schematicHint: { x: 58, y: 30 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Core", freshnessState: "current", verificationStatus: "verified", verificationNote: null },
      testFixture: null,
    },
    {
      id: "dunwoody-library",
      livedName: "Dunwoody Library",
      officialName: "Dunwoody Branch, DeKalb County Public Library",
      placeClass: "Civic & library",
      address: "5339 Chamblee Dunwoody Road, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Open today, Monday, 10 AM to 8 PM.",
      statusKind: "computed-known",
      phone: "770-512-4640",
      mentalModelDetails: [
        { text: "Shares the site with the Dunwoody Cultural Arts Center and Stage Door Theatre at the same address.", verificationStatus: "verified", basis: "Ledger DUN-029." },
        { text: "Holiday hours can differ from the regular hours widget. The library holiday announcement controls, not the widget.", verificationStatus: "verified", basis: "Nov 28 assembly data-quality warning: the events widget showed regular hours on Thanksgiving Day, against the library own closure announcement." },
      ],
      interiorZones: [
        { label: "Branch", detail: "Mon to Wed 10 AM to 8 PM, Thu to Sat 10 AM to 5 PM, Sun closed" },
      ],
      interiorCollapsed: false,
      standingTable: [
        { label: "Hours", value: "Mon to Wed 10 AM to 8 PM; Thu to Sat 10 AM to 5 PM; Sun closed" },
        { label: "Phone", value: "770-512-4640" },
      ],
      standingTableNote: "Standing facts. Checked Nov 28, 2026. Nov 30 hours confirmed in the library events system listing retrieved Nov 30, 2026: Mon, Nov 30, 10 AM to 8 PM.",
      gapField: null,
      lat: 33.944292, lng: -84.33178,
      coordinateBasis: "Places listing for Dunwoody Library, dekalblibrary.org, retrieved Nov 30, 2026: exact location 33.944292, -84.33178.",
      schematicHint: { x: 55, y: 48 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Core", freshnessState: "current", verificationStatus: "verified", verificationNote: null },
      testFixture: null,
    },
    {
      id: "dunwoody-village",
      livedName: "Dunwoody Village",
      officialName: "Dunwoody Village (Regency Centers)",
      placeClass: "District anchor",
      address: "1317 Dunwoody Village Parkway, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Not re-checked since Sep. Call to confirm store hours.",
      statusKind: "honest-unknown",
      phone: null,
      mentalModelDetails: [
        { text: "Fresh Market is the daily retail anchor for the Village core, per the landlord page summary in the census.", verificationStatus: "evidenced", basis: "Census business file A4: Fresh Market-anchored daily retail, landlord page read Nov 28, 2026." },
      ],
      interiorZones: [],
      interiorCollapsed: true,
      standingTable: null,
      standingTableNote: null,
      gapField: null,
      lat: null, lng: null,
      coordinateBasis: null,
      schematicHint: null,
      honesty: { checkedDate: "2026-09-12", checkedDateLine: "Checked Sep 12", cadenceClass: "Useful-A", freshnessState: "overdue", verificationStatus: "evidenced", verificationNote: "Overdue state is a Phase 4 test fixture. See testFixture and the manifest." },
      testFixture: "FIXTURE: The overdue state, the Sep 12, 2026 checked date, and the collapsed interior on this real place are a constructed Phase 4 test state. They are not a claim that this place was last checked on that date in the real project record. App copy shows only the H5 checked date words.",
    },
    {
      id: "spruill-gallery",
      livedName: "Spruill Gallery",
      officialName: "Spruill Gallery and Gift Shop, Spruill Center for the Arts",
      placeClass: "Arts & culture",
      address: "4681 Ashford Dunwoody Road, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "Closed on Mondays. Open Tuesday to Saturday 10 AM to 6 PM, Sunday 12 to 5 PM, in published November hours.",
      statusKind: "computed-known",
      phone: null,
      mentalModelDetails: [
        { text: "The Holiday Art Fair runs here Nov 13 to Dec 23, with handmade work by Georgia artists.", verificationStatus: "evidenced", basis: "Spruill Holiday Art Fair page in the Nov 28 assembly." },
      ],
      interiorZones: [
        { label: "Gallery", detail: "Holiday Art Fair, Nov 13 to Dec 23" },
      ],
      interiorCollapsed: false,
      standingTable: null,
      standingTableNote: null,
      gapField: null,
      lat: 33.931298, lng: -84.337165,
      coordinateBasis: "Places listing for Spruill Gallery and Gift Shop, spruillarts.org, retrieved Nov 30, 2026: exact location 33.931298, -84.337165.",
      schematicHint: { x: 48, y: 66 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Core", freshnessState: "current", verificationStatus: "evidenced", verificationNote: null },
      testFixture: null,
    },
    {
      id: "city-hall",
      livedName: "City Hall",
      officialName: "City of Dunwoody, City Hall",
      placeClass: "Civic & library",
      address: "4800 Ashford Dunwoody Road, Dunwoody, GA 30338",
      jurisdiction: "Dunwoody",
      isRing: false,
      scopeLine: null,
      statusLine: "City Council meets here today at 6 PM.",
      statusKind: "computed-known",
      phone: "678-382-6700",
      mentalModelDetails: [
        { text: "Current City Hall address and phone are from the current dunwoodyga.gov footer. Older city documents show a different address and do not control.", verificationStatus: "verified", basis: "Ledger DUN-007." },
      ],
      interiorZones: [],
      interiorCollapsed: false,
      standingTable: null,
      standingTableNote: null,
      gapField: null,
      lat: 33.936884, lng: -84.338568,
      coordinateBasis: "Places listing for Dunwoody City Hall, dunwoodyga.gov, retrieved Nov 30, 2026: exact location 33.936884, -84.338568. MapCarta, from OpenStreetMap, gives 33.9369, -84.33871, consistent at this precision.",
      schematicHint: { x: 46, y: 60 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Core", freshnessState: "current", verificationStatus: "verified", verificationNote: null },
      testFixture: null,
    },
    {
      id: "st-jude-the-apostle",
      livedName: "St. Jude",
      officialName: "Saint Jude the Apostle Catholic Church",
      placeClass: "Faith & worship",
      address: "7171 Glenridge Drive, Sandy Springs, GA 30328",
      jurisdiction: "Sandy Springs",
      isRing: true,
      scopeLine: "In Sandy Springs.",
      statusLine: "Not confirmed today. Phone below.",
      statusKind: "honest-unknown",
      phone: "770-394-3896",
      mentalModelDetails: [
        { text: "Ring parish for the Dunwoody and Sandy Springs corridor. It is not in Dunwoody.", verificationStatus: "verified", basis: "Ledger DUN-056, existence and address verified." },
        { text: "Advent Penance Evening with Family Pizza and Penance is listed for Wednesday, Dec 2 on the parish homepage. No time was stated in the text read.", verificationStatus: "evidenced", basis: "Parish homepage read Nov 28, 2026 in the Phase 0 assembly." },
      ],
      interiorZones: [],
      interiorCollapsed: false,
      standingTable: null,
      standingTableNote: null,
      gapField: null,
      lat: 33.950374, lng: -84.36308,
      coordinateBasis: "Places listing for St Jude the Apostle, judeatl.com, retrieved Nov 30, 2026: exact location 33.950374, -84.36308.",
      schematicHint: { x: 22, y: 38 },
      honesty: { checkedDate: "2026-11-28", checkedDateLine: "Checked Nov 28, 2026", cadenceClass: "Useful-A", freshnessState: "current", verificationStatus: "verified", verificationNote: "Existence and address verified. Todays Mass times were not confirmed from the parish own site in the Nov 28 assembly, so the status line is the honest-unknown form. No drive time is stated in the scope line because no drive time from Mill Glen is sourced in the project record." },
      testFixture: null,
    },
  ] as PlaceItem[],

  faithDirectory: [
    {
      id: "jw-dunwoody",
      congregation: "Dunwoody - GA (USA)",
      tradition: "Jehovah's Witnesses",
      language: "English",
      address: "2300 Dunwoody Club Dr, Atlanta, GA 30350-5409",
      jurisdiction: "Atlanta (Dunwoody area, 30350)",
      meetings: [
        { label: "Midweek", value: "Tuesday 7:00 PM" },
        { label: "Weekend", value: "Sunday 10:00 AM" },
      ],
      sourceName: "JW Hub Meetings locator, hub.jw.org/meetings",
      sourceBasis:
        "First-hand live-browser check, Nov 30, 2026: ZIP 30338 search on the public JW Hub Meetings locator returned 3 congregations; the Dunwoody result lists congregation name, language, full Kingdom Hall address, and midweek and weekend meeting days and times. No sign-in was used.",
      checkedDate: "2026-11-30",
      verificationStatus: "verified" as VerificationStatus,
      limitations:
        "The locator shows days and times with no time-zone label. Congregation details open as in-page panels; there is no per-congregation URL. Times are as displayed by the locator on Nov 30, 2026 and are not second-sourced.",
      correctionNote:
        "This entry CORRECTS the Phase 0+1 census statement that Jehovah's Witnesses publish nothing by design. That statement is wrong: JW.org's public meeting locator publishes congregation, address, and meeting times. Correction of record: phase-4/research/jw-verification.md and phase-4/research/jw-live-verification.md. Census files are not edited; a census errata is filed for the Phase 6 roster revision.",
    },
  ],

  changes: [
    {
      id: "change-stable-opened-late",
      state: "Opened",
      name: "{S}table",
      area: "Dunwoody Village, 1317 Dunwoody Village Parkway",
      eventDate: "2026-04-09",
      eventDateLabel: "Opened Apr 9, 2026",
      firstSeenDate: "2026-06-08",
      firstSeenLabel: "First seen Jun 8, 2026",
      verifiedDate: "2026-11-28",
      latenessLine: "We learned about this one 60 days after it opened.",
      basisLine: "Opened Apr 9 in Dunwoody Village, replacing Steak and Grace, per the City Manager report. Discover Dunwoody reel announcing the freshly opened restaurant is dated Jun 8, 2026.",
      correctionNote: null,
      sourceId: "DUN-SRC-304",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced",
    },
    {
      id: "change-wasabi-closed",
      state: "Closed",
      name: "Wasabi House",
      area: "The Shops of Dunwoody",
      eventDate: "2026-06-14",
      eventDateLabel: "Closed Jun 14, 2026",
      firstSeenDate: "2026-06-24",
      firstSeenLabel: "First noticed Jun 24, 2026",
      verifiedDate: "2026-11-28",
      latenessLine: "Closed after 27 years. No advance announcement was found.",
      basisLine: "North Atlanta Star roundup, Jun 24, 2026: Wasabi House closed June 14 after 27 years in business.",
      correctionNote: null,
      sourceId: "OPENINGS-BACKTEST-CLOSINGS",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced",
    },
    {
      id: "change-stage-corrected",
      state: "Corrected",
      name: "Stäge Kitchen & Bar",
      area: "Campus 244, 110 Campus Way",
      eventDate: "2026-05-15",
      eventDateLabel: "Opened May 15, 2026",
      firstSeenDate: "2026-05-13",
      firstSeenLabel: "First seen May 13, 2026",
      verifiedDate: "2026-11-28",
      latenessLine: null,
      basisLine: "Discover Dunwoody post, May 13, 2026, announcing the restaurant had opened its doors. What Now listed an opening date of May 15, 2026.",
      correctionNote: { date: "2026-11-28", text: "Correction, Nov 28, 2026: The City Manager report says this restaurant opened on April 28, 2026, which reads as a soft opening before the May 15 date. Both dates are now carried. The original entry above is not edited." },
      sourceId: "DUN-SRC-304",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced",
    },
    {
      id: "change-jetset-coming",
      state: "Coming",
      name: "JETSET Pilates",
      area: "The Shops of Dunwoody",
      eventDate: null,
      eventDateLabel: "Studio says January 2027",
      firstSeenDate: "2026-11-28",
      firstSeenLabel: "First seen Nov 28, 2026",
      verifiedDate: "2026-11-28",
      latenessLine: null,
      basisLine: "The studio own site says Coming Soon, January 2027, as checked Nov 28, 2026 in the openings back-test. No day in January is stated, so no day is shown.",
      correctionNote: null,
      sourceId: "OPENINGS-BACKTEST-EXCLUDED",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced",
    },
    {
      id: "change-miniso-h9",
      state: "Opened",
      name: "Miniso",
      area: "Perimeter Mall",
      eventDate: null,
      eventDateLabel: "Opened in 2026. No opening day was pinned to a credible source.",
      firstSeenDate: "2026-11-28",
      firstSeenLabel: "First seen on our Nov 28 check.",
      verifiedDate: "2026-11-28",
      latenessLine: null,
      basisLine: "Discover Dunwoody tour of the newly opened Miniso is dated Aug 25, 2026. The mall directory source for this tenant is undateable, so the entry carries the date of our check, not a source date.",
      correctionNote: null,
      sourceId: "DUN-SRC-304",
      checkedDate: "2026-11-28",
      verificationStatus: "evidenced",
    },
  ] as ChangeEntry[],

  ask: [
    {
      id: "ask-tree-removal",
      question: "Can I remove a tree in my yard in Dunwoody?",
      answerType: "cited",
      plainAnswer:
        "On a single-family lot, no tree removal permit is required for trees outside the 75-foot city stream buffer. Any tree inside the 75-foot stream buffer needs a tree removal permit, for any size tree.",
      whatThisMeans:
        "What this means for you: if your tree is near a stream, creek, lake, or river, check the buffer first. Inside the buffer, the city also requires a certified arborist letter showing the tree is dead, diseased, dying, or hazardous, unless a variance path is used.",
      receipt: {
        sourceName: "City of Dunwoody Tree Regulations, with Chapter 16, Division 6 as reproduced in City packets",
        owner: "City of Dunwoody, Community Development Department",
        exactSection: "Sec. 16-106(c)(3) for the single-family exemption; Sec. 16-106(a)(2) for any tree in the 75-foot stream buffer; Sec. 16-108(d) for the buffer removal standard",
        checkedDate: "2026-11-28",
        sourcePublishedDate: null,
        passageSummary:
          "Summary, not a quote: the ledger addendum summarizes the code as exempting single-family lots outside the buffer from a tree removal permit, requiring a permit for any buffer tree, and limiting buffer removals to trees found dead, diseased, dying, insect-infested, or hazardous, plus public roads, utilities, and drainage work.",
        officialLink: "https://www.dunwoodyga.gov/government/departments/community-development/permits-inspections/tree-regulations",
      },
      gapStatement: null,
      directContact: "Questions about trees on public property: David Ham, 678-382-6805, per the City Tree Regulations page in the ledger. Permitting phone carried in the ledger: 678-382-6821.",
      nearestSourceableFact: null,
      verificationStatus: "evidenced",
      verificationLabel: "Evidenced. Pending direct Municode re-read.",
      correctionOutcomeExample: null,
    },
    {
      id: "ask-daycare-waitlist",
      question: "Is there a waitlist opening at a Dunwoody daycare?",
      answerType: "no-public-source",
      plainAnswer:
        "There is no public source for daycare waitlist status in Dunwoody. Waitlist status is published nowhere in the census. It is a phone call to the school.",
      whatThisMeans: null,
      receipt: null,
      gapStatement:
        "Gap: every Dunwoody preschool and daycare in the census publishes alone, with parent communication through a closed app or portal. Closures and waitlists travel by that closed channel only. Dunwoody Prep, for example, describes its own system as a waiting pool, not a waiting list, on its admissions page.",
      directContact:
        "Call the schools admissions office. For Dunwoody Prep, the verified contact in the ledger is 770-396-2973, at 5493 Chamblee Dunwoody Road.",
      nearestSourceableFact:
        "Nearest sourceable fact: private school admissions deadlines are public and are listed in Deadlines, including Marist on Jan 22, OLA on Jan 31, St. Jude on Feb 8, and Epstein on Feb 14, 2027.",
      verificationStatus: "verified",
      verificationLabel: null,
      correctionOutcomeExample: null,
    },
    {
      id: "ask-fence-partial",
      question: "How tall can my fence be, and do I need a permit?",
      answerType: "partial",
      plainAnswer:
        "In residential districts, a fence in a street yard can be up to 4 feet. Other fences and walls are limited to 8 feet unless another rule states otherwise. No permit is required for a fence completely to the rear of a home. A permit is required for a new fence, a vehicular gate, or a fence replacement in a front yard, on a corner lot, or in a stream buffer. This answer is partial because the direct code re-read is still owed.",
      whatThisMeans:
        "What this means for you: a rear-yard-only fence is the no-permit case. Anything in a front yard, on a corner lot, or near a stream needs the permit step first.",
      receipt: {
        sourceName: "City of Dunwoody Fence Permit Application, reproducing Sec. 27-267 and Sec. 27-266, and the City Frequent Code Violations page",
        owner: "City of Dunwoody, Community Development Department",
        exactSection: "Sec. 27-267 for height; Sec. 27-266(1) for permits",
        checkedDate: "2026-11-28",
        sourcePublishedDate: null,
        passageSummary:
          "Summary, not a quote: the ledger addendum summarizes the reproduced code text as setting a 4-foot street yard limit, an 8-foot limit for other fences, and a permit rule that exempts a fence completely to the rear of a residential home.",
        officialLink: "https://www.dunwoodyga.gov/government/departments/community-development/code-enforcement/frequent-code-violations",
      },
      gapStatement: null,
      directContact: null,
      nearestSourceableFact: null,
      verificationStatus: "evidenced",
      verificationLabel: "Partial. Evidenced. Pending direct Municode re-read.",
      correctionOutcomeExample: null,
    },
  ] as AskAnswer[],

  guides: {
    featuredGuide: {
      id: "guide-new-resident",
      title: "New in Dunwoody: your first 30 days",
      whoFor: "New and newer Dunwoody households",
      depth: "FULL",
      checkedDate: "2026-11-28",
      checkedDateLine: "Checked Nov 2026",
      outcomeLine: "Done looks like this: services on, library card in hand, alerts on, and school dates on your calendar.",
      steps: [
        { order: 1, title: "Start trash, recycling, and yard waste service", answer: "DeKalb County, not the City, runs collection in Dunwoody. Service is once a week, with garbage, recycling, and yard trimmings on the same assigned day. New residents establish service with proof of ownership or a lease.", action: "Contact DeKalb County Sanitation Customer Care, 404-294-2900.", sourceId: "DUN-008", checkedDate: "2026-11-28", verificationStatus: "verified" as VerificationStatus },
        { order: 2, title: "Put carts out at the right time", answer: "Carts go out after 7 PM the night before and by 7 AM on collection day. Recyclables go loose in the blue cart, plastics 1 and 2 only.", action: "Set a reminder for the night before your assigned day.", sourceId: "DUN-011", checkedDate: "2026-11-28", verificationStatus: "verified" as VerificationStatus },
        { order: 3, title: "Get a library card at Dunwoody Library", answer: "The Dunwoody branch is at 5339 Chamblee Dunwoody Road, open Mon to Wed 10 AM to 8 PM, Thu to Sat 10 AM to 5 PM, closed Sundays.", action: "Visit the branch, 770-512-4640.", sourceId: "DUN-029", checkedDate: "2026-11-28", verificationStatus: "verified" as VerificationStatus },
        { order: 4, title: "Sign up for both alert systems", answer: "The City uses Nixle. The County uses DeKalbAlert, which replaced the retired county system in 2026. Sign up for both. No launch date for either change is printed here, because the project record carries a date conflict for DeKalbAlert.", action: "Use the City emergency alerts page for Nixle, and the County page for DeKalbAlert.", sourceId: "DUN-SRC-326", checkedDate: "2026-11-28", verificationStatus: "evidenced" as VerificationStatus },
        { order: 5, title: "Put the school dates on your calendar", answer: "School Choice applications close Dec 11, 2026. Private admissions deadlines run from Jan 22 to Mar 1, 2027 in the Deadlines list.", action: "Open Deadlines and save the dates that fit your household.", sourceId: "DUN-SRC-401", checkedDate: "2026-11-28", verificationStatus: "verified" as VerificationStatus },
        { order: 6, title: "Learn your two parks first", answer: "Brook Run Park is the large park, at 4770 N. Peachtree Road, with the Saturday farmers market at its front entrance. Dunwoody Nature Center is 22 free acres at 5343 Roberts Drive, open sunrise to sunset.", action: "Open the Map place pages for Brook Run Park and Dunwoody Nature Center.", sourceId: "DUN-019", checkedDate: "2026-11-28", verificationStatus: "verified" as VerificationStatus },
      ],
    },
    indexGroups: [
      {
        group: "Current season",
        guides: [
          { id: "guide-camps-summer", title: "Camps and Summer", whoFor: "Parents planning registration season", depth: "FULL, wired to Deadlines. Registration dates live in Deadlines, never copied here.", checkedDate: "2026-11-28", stepCount: null },
          { id: "guide-faith-worship", title: "Faith and Worship", whoFor: "Households finding a congregation", depth: "Directory-grade, with quarterly standing tables and Advent and Easter re-checks for parishes.", checkedDate: "2026-11-28", stepCount: null },
        ],
      },
      {
        group: "Evergreen",
        guides: [
          { id: "guide-help-services", title: "Help and Services", whoFor: "Anyone who needs food, language, or community help", depth: "FULL, with verified contacts and check dates.", checkedDate: "2026-11-28", stepCount: null },
          { id: "guide-new-resident-index", title: "New Resident", whoFor: "New and newer Dunwoody households", depth: "FULL. The featured guide above.", checkedDate: "2026-11-28", stepCount: 6 },
        ],
      },
    ],
    v1SetNote: "V1 guide set is only the PRD section 4.5 set: Help and Services FULL, New Resident FULL, Camps and Summer FULL, Faith and Worship directory-grade. No other guide is listed.",
  },

  patterns: {
    note: "Mandatory Phase 4 test content from pattern-system.md. Each entry points at real content in this file. Fixture states are labeled.",
    freshH1H2: { pattern: "H1 + H2, fresh", exampleId: "evt-2026-11-30-council", text: "Dunwoody City Council Meeting, Monday, Nov 30, 6 PM, City Hall. Proof: City calendar listing, checked Nov 30, 2026." },
    overdueH1Downgrade: { pattern: "H1, overdue downgrade", exampleId: "dunwoody-village", text: "Dunwoody Village hours are carried as: Not re-checked since Sep. Call to confirm. The place interior is collapsed.", fixture: true },
    nothingScheduledH3: { pattern: "H3, nothing scheduled", example: "Nothing at Dunwoody Library on Sunday, Dec 6. The library is closed on Sundays. Next opening: Monday, Dec 7, 10 AM to 8 PM.", exampleId: "week-daynothing-2026-12-06-library" },
    couldntCheckH3: { pattern: "H3, couldnt check", example: "The Nature Center has not posted todays programs for Monday, Nov 30. Grounds are open sunrise to sunset, and the number is 770-394-3322. The next Nature Center item in this content set is its standing grounds opening, today.", exampleId: "dunwoody-nature-center" },
    h4NoSource: { pattern: "H4, no public source", exampleId: "ask-daycare-waitlist" },
    overdueH5: { pattern: "H5, overdue", exampleId: "dunwoody-village", line: "Checked Sep 12", fixture: true },
    honestUnknownH6: { pattern: "H6, honest unknown", exampleId: "st-jude-the-apostle", line: "Not confirmed today. Phone below." },
    h7Outcome: { pattern: "H7, correction outcome", exampleId: "change-stage-corrected", text: "Correction applied, Nov 28, 2026: a second opening date from the City Manager report was added as a dated correction note. The original entry was not edited. Reason stated in the note." },
    h8StandingTable: { pattern: "H8, standing table with an H4 field", exampleId: "mill-glen-club", note: "Mill Glen standing table above, with its member events calendar carried as an H4 gap field in the same place record." },
    h9SnapshotStamp: { pattern: "H9, snapshot date stamp", exampleId: "change-miniso-h9", line: "First seen on our Nov 28 check." },
    h10Partial: { pattern: "H10, partial answer", exampleId: "ask-fence-partial" },
    h10CitedEvidenced: { pattern: "H10, cited answer at evidenced status", exampleId: "ask-tree-removal", label: "Evidenced. Pending direct Municode re-read." },
  },
};

export type Content = typeof content;
