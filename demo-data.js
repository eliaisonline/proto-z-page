// Fictional scenario for the Body-Activated Diary prototype. Shared by app/index.html and demo.html.

export const DB_NAME = 'cue-diary', DB_VERSION = 2;
const DAY = 864e5, HOUR = 36e5;

// ---------- IndexedDB (same schema as the app) ----------
export function openDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const [name, keyPath] of [['events', 'id'], ['threads', 'id'], ['sessions', 'id'], ['meta', 'key']]) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath });
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const wrap = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = tx => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });

export async function readAll() {
  const db = await openDb();
  const get = n => wrap(db.transaction(n, 'readonly').objectStore(n).getAll());
  const out = { events: await get('events'), threads: await get('threads'), sessions: await get('sessions') };
  db.close();
  return out;
}

export async function replace(events, threads) {
  const db = await openDb();
  const tx = db.transaction(['events', 'threads'], 'readwrite');
  const ev = tx.objectStore('events'), th = tx.objectStore('threads');
  ev.clear(); th.clear();
  events.forEach(e => ev.put(e));
  threads.forEach(t => th.put(t));
  await done(tx);
  db.close();
}

// ---------- the scenario ----------
// d = days ago, t = clock time. v: 1 pleasant, 0 not sure, -1 unpleasant.
// close = the evening close: delay in hours, confirmed valence, weight 1-5.
// later = notes added afterwards from the thread page.
export const SCENARIO = [
  { key: 'anna', label: 'Anna', entries: [
    { d: 13, t: '21:40', v: -1, who: ['partner'], where: ['home'],
      note: "Fought with Anna on the phone again. She doesn't get that I'm stressed, I'm not ignoring her.",
      close: { delay: 1, v: -1, w: 4 },
      later: [{ d: 12, t: '08:20', text: "Maybe she is having a hard time too. She's been working late all week and she never says anything." }] },
    { d: 9, t: '19:30', v: 1, who: ['partner'], where: ['leisure'],
      note: "Saw Anna after her work and we cleared it up. It's better, I can breathe a bit more.",
      close: { delay: 2.8, v: 0, w: 3 },
      later: [{ d: 6, t: '22:10', text: "There's still some pressure in my chest. I think I'm waiting for the next fight, maybe I should tell her when I'm tired." }] },
    { d: 0, ago: 1.5, v: 0, who: ['partner'], where: ['home'],
      note: "Anna asked if we can talk tonight. I don't know if I'm nervous or just curious." }
  ]},
  { key: 'project', label: 'Affective project', entries: [
    { d: 8, t: '15:20', v: 0, who: ['alone'], where: ['study'],
      note: "The affective project is bigger than I thought. I don't know where to start.",
      close: { delay: 4, v: -1, w: 3 } },
    { d: 5, t: '08:50', v: -1, who: ['alone'], where: ['home'],
      note: "Slept badly again. I'm nervous and I haven't even opened the laptop.",
      close: { delay: 6, v: -1, w: 3 } },
    { d: 4, t: '16:10', v: -1, who: ['alone'], where: ['study'],
      note: "Watching people cry in videos for the project is heavy. It doesn't help today but I have to do it.",
      close: { delay: 4.5, v: -1, w: 4 },
      later: [{ d: 3, t: '18:30', text: "Did the videos in short blocks with a walk in between and it was better. Maybe the problem was doing all of it at once." }] },
    { d: 1, t: '17:30', v: 1, who: ['alone'], where: ['study'],
      note: "Finished the first part of the review. It looks less scary written down.",
      close: { delay: 3, v: 1, w: 2 } },
    { d: 0, ago: 3, v: -1, who: ['alone'], where: ['study'],
      note: "More videos today. I'm tired and the deadline feels close." }
  ]},
  { key: 'family', label: 'Family', entries: [
    { d: 11, t: '18:30', v: 1, who: ['family'], where: ['home'],
      note: "Called my sister. We talked about nothing for an hour and I feel lighter.",
      close: { delay: 2, v: 1, w: 4 } },
    { d: 7, t: '20:15', v: -1, who: ['family'], where: ['home'],
      note: "Mum called and asked about the exams again. I hung up feeling worse than before.",
      close: { delay: 1.5, v: -1, w: 4 } },
    { d: 3, t: '19:00', v: 1, who: ['family'], where: ['home'],
      note: "Short call with my sister. She makes everything sound smaller.",
      close: { delay: 1.5, v: 1, w: 3 } },
    { d: 2, t: '20:40', v: -1, who: ['family'], where: ['home'],
      note: "Mum again, same questions. I got tense in the first minute.",
      close: { delay: 1.2, v: -1, w: 4 },
      later: [{ d: 1, t: '09:10', text: "Reading the thread, calls with my sister always end well and calls with mum always end badly. I want to see what I do in the first minute." }] }
  ]},
  { key: 'luca', label: 'Luca', entries: [
    { d: 6, t: '12:40', v: -1, who: ['friends'], where: ['work_study'],
      note: "Luca really made me angry. He took up my whole morning and I already have a thousand things to do.",
      close: { delay: 5, v: -1, w: 5 },
      later: [{ d: 5, t: '10:00', text: "Slept on it. I'm angry at him but also at myself, I could have said I only had half an hour." }] },
    { d: 2, t: '10:15', v: 0, who: ['friends'], where: ['leisure'],
      note: "Ran into Luca at the bar. He said sorry for the other day and it was a bit awkward.",
      close: { delay: 5, v: 1, w: 2 } }
  ]}
];

// Sensor false alarms: no thread, no note. They only show up as dots on the day strip.
export const NOISE = [{ d: 0, ago: 2 }, { d: 1, t: '14:05' }];

export function build() {
  const now = Date.now();
  const clock = (d, t) => {
    const [h, m] = t.split(':').map(Number);
    const x = new Date(now);
    x.setDate(x.getDate() - d);
    x.setHours(h, m, 0, 0);
    return x.getTime();
  };
  const when = s => (s.ago != null ? now - s.ago * HOUR : clock(s.d, s.t));
  const iso = ms => new Date(ms).toISOString();

  const events = [], threads = [];
  let n = 0;
  const uid = ms => ms * 10 + (n++ % 10); // unique even if two entries share a minute

  SCENARIO.forEach((th, i) => {
    const times = th.entries.map(when);
    threads.push({ id: 'thr_' + (now + i), label: th.label, created: iso(Math.min(...times)), default_sphere: null });
    th.entries.forEach((s, j) => {
      const ts = times[j];
      const close = s.close ? {
        timestamp: iso(Math.min(ts + s.close.delay * HOUR, now)),
        delay_hours: s.close.delay,
        valence_confirmed: s.close.v,
        valence_changed: s.close.v !== s.v,
        weight: s.close.w,
        activity_note_late: null
      } : null;
      events.push({
        id: 'evt_' + uid(ts), timestamp: iso(ts), source: 'manual',
        pathway: null, ans_classification: null, biometrics: null,
        user_annotation: {
          triaging_status: 'real_activation', valence: s.v,
          social_sphere: s.who, setting: s.where,
          thread_id: 'thr_' + (now + i), activity_note: s.note, coping_habit: null
        },
        cold_close: close,
        revisits: (s.later || []).map(r => {
          const rt = clock(r.d, r.t);
          return { timestamp: iso(rt), age_days: Math.floor((rt - ts) / DAY), text: r.text };
        }),
        episode_id: null, status: 'completed', resolution_timestamp: iso(ts + 45e3)
      });
    });
  });

  NOISE.forEach(s => {
    const ts = when(s);
    events.push({
      id: 'evt_' + uid(ts), timestamp: iso(ts), source: 'manual',
      pathway: null, ans_classification: null, biometrics: null,
      user_annotation: { triaging_status: 'physical_noise', valence: null, social_sphere: [], setting: [], thread_id: null, activity_note: null, coping_habit: null },
      cold_close: null, revisits: [], episode_id: null, status: 'noise_filtered', resolution_timestamp: iso(ts)
    });
  });

  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return { events, threads };
}

// ---------- research mode ----------
// With research mode on, the app copies entries to the private data repo, one file per day.
// Demo entries must never end up there.
export function researchModeOn() {
  try { return !!JSON.parse(localStorage.getItem('cue-sync') || '{}').on; } catch (e) { return false; }
}
// Switches it off and keeps the token. Returns true if it was on.
export function switchOffResearchMode() {
  try {
    const cfg = JSON.parse(localStorage.getItem('cue-sync') || '{}');
    if (cfg.on) {
      cfg.on = false;
      localStorage.setItem('cue-sync', JSON.stringify(cfg));
      return true;
    }
  } catch (e) {}
  return false;
}

// ---------- first visit ----------
// Whoever opens the app for the first time on an empty browser gets the scenario, so a shared
// link shows the persona. It is stored in that browser only. Nothing is seeded when entries
// already exist, when research mode is on, or after the scenario was loaded or emptied once.
const FLAG = 'proto-z-demo-seeded';
export function markSeeded() { try { localStorage.setItem(FLAG, '1'); } catch (e) {} }
export async function seedIfFirstVisit() {
  try {
    if (new URLSearchParams(location.search).has('clear')) return false;
    if (localStorage.getItem(FLAG) || researchModeOn()) return false;
    const { events, threads } = await readAll();
    if (events.length || threads.length) return false;
    const d = build();
    await replace(d.events, d.threads);
    markSeeded();
    return true;
  } catch (e) {
    return false;
  }
}
