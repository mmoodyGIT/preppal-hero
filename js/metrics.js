// =============================================================================
// KPI tracking: tiny, local, no personal data, no external analytics.
// track("event_name", { ...props }) appends { t, name, props, sid } to state.
// The Metrics page (Phase 6) turns these into the KPI dashboard.
// =============================================================================

import { getState, setState } from "./state.js";

const MAX_EVENTS = 3000;

function sessionId() {
  try {
    let id = sessionStorage.getItem("preppal.sid");
    if (!id) {
      id = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem("preppal.sid", id);
    }
    return id;
  } catch {
    return "nosession";
  }
}

export function track(name, props = {}) {
  setState(
    (s) => {
      s.metrics.events.push({ t: Date.now(), name, props, sid: sessionId() });
      if (s.metrics.events.length > MAX_EVENTS) s.metrics.events.splice(0, s.metrics.events.length - MAX_EVENTS);
    },
    { silent: true }
  );
}

/** Record one site_visit per browser session. */
export function trackVisit(page) {
  try {
    if (sessionStorage.getItem("preppal.visited")) return;
    sessionStorage.setItem("preppal.visited", "1");
  } catch {
    /* private mode: count every page load */
  }
  track("site_visit", { page });
}

export const events = () => getState().metrics.events;
