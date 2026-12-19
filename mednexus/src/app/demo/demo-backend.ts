/**
 * Browser-only implementation of the MedNexus REST API, used when the app is published
 * as a static site (GitHub Pages) without the Laravel backend.
 * Same routes and JSON shapes as the real API; state is kept in localStorage.
 */
import { HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, defer, delay, from, of, throwError } from 'rxjs';
import { isoDate, parseLocal } from '../core/i18n/i18n.service';
import { demoEmit } from './demo-bus';
import { CORPUS } from './demo-corpus';
import {
  ARTICLES, DEMO_PASSWORD, DEMO_USERS, DOCTORS, DemoDoctor, DemoHospital, HOSPITALS, SERVICE_LABELS, SPECIALTIES,
  TODAY_PATIENTS, TRIAGE_HIGH, TRIAGE_MEDIUM, URGENT_SEED, WORKING_HOURS,
} from './demo-data';

type Json = Record<string, unknown>;

interface Patient { id: number; name: string; email: string | null; phone: string | null; dob: string | null; gender: string | null; blood: string | null; allergies: string | null }
interface Appt { id: number; reference: string; slot_id: number; doctor_id: number; patient_id: number; patient_name: string; patient_email: string | null; patient_phone: string | null; reason: string | null; type: string; status: string; starts_at: string; notes: string | null }
interface Rec { id: number; patient_id: number; doctor_id: number; date: string; diagnosis: string; details: string | null; prescription: string | null }
interface Resp { id: number; message: string; eta_minutes: number | null; author: string; hospital_id: number | null; created_at: string }
interface Urgent { key: number; id: string; message: string; priority: string; status: string; latitude: number | null; longitude: number | null; location_label: string | null; created_at: string; responded_at: string | null; photo: string | null; patient_name: string | null; contact_phone: string | null; assigned_hospital_id: number | null; responses: Resp[] }
interface State { day: string; seq: number; patients: Patient[]; appts: Appt[]; records: Rec[]; urgent: Urgent[]; hospitals: Record<number, { status: string; services: Record<string, string> }> }

const STORAGE_KEY = 'mednexus.demo.v1';
const today = () => isoDate(new Date());
const nowIso = () => new Date().toISOString();
const pad = (n: number) => String(n).padStart(2, '0');
const localIso = (d: Date) => `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
const addDays = (date: string, n: number) => { const d = parseLocal(date); return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };

// ---------------------------------------------------------------- state
function seed(): State {
  const s: State = { day: today(), seq: 1000, patients: [], appts: [], records: [], urgent: [], hospitals: {} };
  TODAY_PATIENTS.forEach((p, i) => {
    const patient: Patient = { id: i + 1, name: p.name, email: `${p.name.toLowerCase().replace(' ', '.')}@example.test`, phone: `+216 55 ${300 + i * 111} ${400 + i * 37}`, dob: p.dob, gender: p.gender, blood: p.blood, allergies: null };
    s.patients.push(patient);
    p.records.forEach(([days, diagnosis, details, prescription]) =>
      s.records.push({ id: s.seq++, patient_id: patient.id, doctor_id: 1, date: addDays(today(), days), diagnosis, details, prescription }));
    const slot = slotId(1, today(), p.time);
    s.appts.push({ id: s.seq++, reference: ref(), slot_id: slot, doctor_id: 1, patient_id: patient.id, patient_name: patient.name, patient_email: patient.email, patient_phone: patient.phone, reason: p.reason, type: p.reason.startsWith('Follow-up') ? 'follow-up' : 'consultation', status: p.status, starts_at: `${today()}T${p.time}:00`, notes: null });
  });
  URGENT_SEED.forEach(([name, message, priority, minutes, lat, lng]) => {
    s.urgent.push({ key: s.seq++, id: uuid(), message, priority, status: 'pending', latitude: lat, longitude: lng, location_label: 'Near Riverside', created_at: new Date(Date.now() - minutes * 60000).toISOString(), responded_at: null, photo: null, patient_name: name, contact_phone: '+216 22 418 307', assigned_hospital_id: null, responses: [] });
  });
  return s;
}

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as State | null;
    if (s && s.day === today()) return s; // the demo resets every day so "today" stays meaningful
  } catch { /* corrupted → reseed */ }
  const fresh = seed();
  save(fresh);
  return fresh;
}

function save(s: State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Quota exceeded (photos): drop the oldest photos and retry once.
    s.urgent.forEach((u, i) => { if (i < s.urgent.length - 1) u.photo = null; });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }
}

export function resetDemo(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// ---------------------------------------------------------------- helpers
function uuid(): string {
  return globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
function ref(): string {
  return 'MNX-' + Math.random().toString(36).slice(2, 10).toUpperCase();
}
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
const eta = (km: number) => Math.max(2, Math.ceil((km / 35) * 60) + 2);
const initials = (name: string) => name.replace(/^(Dr\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
const ageOf = (dob: string | null) => {
  if (!dob) return null;
  const d = parseLocal(dob); const n = new Date();
  return n.getFullYear() - d.getFullYear() - (n < new Date(n.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
};

// ---------------------------------------------------------------- slots
/** Slot id encodes doctor + local datetime: doctorId * 1e12 + yyyymmddHHMM. */
function slotId(doctorId: number, date: string, time: string): number {
  return doctorId * 1e12 + Number(date.replaceAll('-', '') + time.replace(':', ''));
}
function decodeSlot(id: number): { doctorId: number; date: string; time: string } | null {
  const doctorId = Math.floor(id / 1e12);
  const s = String(id - doctorId * 1e12).padStart(12, '0');
  if (!DOCTORS.some((d) => d.id === doctorId)) return null;
  return { doctorId, date: `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`, time: `${s.slice(8, 10)}:${s.slice(10, 12)}` };
}
function timesFor(date: string): string[] {
  const out: string[] = [];
  for (const [start, end] of WORKING_HOURS[parseLocal(date).getDay()] ?? []) {
    let [h, m] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    while (h * 60 + m + 20 <= eh * 60 + em) {
      out.push(`${pad(h)}:${pad(m)}`);
      m += 20; if (m >= 60) { h++; m -= 60; }
    }
  }
  return out;
}
/** ~25 % of the next two weeks is already booked by other (illustrative) patients. */
function pseudoBooked(id: number, date: string): boolean {
  if (date > addDays(today(), 14)) return false;
  let x = id % 2147483647;
  x = (x ^ (x >>> 13)) * 1274126177;
  return (Math.abs(x) % 4) === 0;
}
function slotsFor(s: State, doctorId: number, date: string) {
  const taken = new Set(s.appts.filter((a) => a.status !== 'Cancelled').map((a) => a.slot_id));
  const now = new Date();
  const times = new Set(timesFor(date));
  // Seeded appointments may sit outside working hours (e.g. on a Sunday): show them as booked.
  s.appts.filter((a) => a.doctor_id === doctorId && a.starts_at.startsWith(date)).forEach((a) => times.add(a.starts_at.slice(11, 16)));
  return [...times].sort().map((time) => {
    const id = slotId(doctorId, date, time);
    const start = parseLocal(`${date}T${time}:00`);
    const end = new Date(start.getTime() + 20 * 60000);
    const booked = taken.has(id) || pseudoBooked(id, date);
    return {
      id, doctor_id: doctorId, starts_at: `${date}T${time}:00`, ends_at: localIso(end), time, end_time: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
      status: booked ? 'booked' : 'available', available: !booked && start > now,
    };
  });
}

// ---------------------------------------------------------------- resources
function hospitalJson(s: State, h: DemoHospital, from?: { lat: number; lng: number }): Json {
  const live = s.hospitals[h.id];
  const services = { ...h.services, ...(live?.services ?? {}) };
  const out: Json = {
    id: h.id, name: h.name, slug: h.slug, address: h.address, district: h.district, city: h.city, phone: h.phone,
    latitude: h.latitude, longitude: h.longitude, status: live?.status ?? h.status,
    emergency_beds_total: h.emergency_beds_total, emergency_beds_available: h.emergency_beds_available,
    services: Object.entries(SERVICE_LABELS).map(([key, label]) => ({ key, label, status: services[key] ?? 'Unavailable' })),
  };
  if (from) {
    const km = Math.round(haversine(from.lat, from.lng, h.latitude, h.longitude) * 10) / 10;
    out['distance_km'] = km;
    out['eta_minutes'] = eta(km);
  }
  return out;
}
function specialtyJson(id: number): Json {
  const sp = SPECIALTIES.find((x) => x.id === id)!;
  return { ...sp, doctors_count: DOCTORS.filter((d) => d.specialty_id === id).length };
}
function doctorJson(s: State, d: DemoDoctor, withReviews = false): Json {
  const { reviews, specialty_id, hospital_id, ...rest } = d;
  return {
    ...rest,
    specialty: specialtyJson(specialty_id),
    hospital: hospitalJson(s, HOSPITALS.find((h) => h.id === hospital_id)!),
    ...(withReviews ? { reviews: reviews.map((r) => ({ id: r.id, author_name: r.author_name, rating: r.rating, comment: r.comment, created_at: new Date(Date.now() - r.days_ago * 864e5).toISOString() })) } : {}),
  };
}
function apptJson(s: State, a: Appt): Json {
  const doctor = DOCTORS.find((d) => d.id === a.doctor_id)!;
  const hospital = HOSPITALS.find((h) => h.id === doctor.hospital_id)!;
  const patient = s.patients.find((p) => p.id === a.patient_id);
  return {
    id: a.id, reference: a.reference, status: a.status, type: a.type, reason: a.reason, starts_at: a.starts_at,
    date: a.starts_at.slice(0, 10), time: a.starts_at.slice(11, 16), patient_id: a.patient_id, patient_name: a.patient_name,
    patient_initials: initials(a.patient_name), patient_email: a.patient_email, patient_phone: a.patient_phone, notes: a.notes,
    doctor: { id: doctor.id, name: doctor.name, title: doctor.title, hospital: { id: hospital.id, name: hospital.name, address: hospital.address } },
    patient: patient ? { id: patient.id, age: ageOf(patient.dob), gender: patient.gender } : null,
  };
}
function urgentJson(s: State, u: Urgent, staff = false, staffHospital?: DemoHospital): Json {
  const assigned = u.assigned_hospital_id ? HOSPITALS.find((h) => h.id === u.assigned_hospital_id) : null;
  const out: Json = {
    id: u.id, message: u.message, priority: u.priority, status: u.status, latitude: u.latitude, longitude: u.longitude,
    location_label: u.location_label, created_at: u.created_at, responded_at: u.responded_at, has_photo: !!u.photo,
    assigned_hospital: assigned ? hospitalJson(s, assigned) : null,
    responses: u.responses.map((r) => ({ id: r.id, message: r.message, eta_minutes: r.eta_minutes, author: r.author, hospital: HOSPITALS.find((h) => h.id === r.hospital_id)?.name ?? null, created_at: r.created_at })),
  };
  if (staff) {
    Object.assign(out, {
      key: u.key, patient_name: u.patient_name, contact_phone: u.contact_phone,
      photo_url: u.photo ? `/api/staff/urgent-requests/${u.key}/photo` : null,
      photo_thumb_url: u.photo ? `/api/staff/urgent-requests/${u.key}/photo?thumb=1` : null,
      latest_response: u.responses.at(-1)?.message ?? null,
    });
    if (staffHospital && u.latitude != null && u.longitude != null) {
      out['distance_km'] = Math.round(haversine(staffHospital.latitude, staffHospital.longitude, u.latitude, u.longitude) * 10) / 10;
    }
  }
  return out;
}
function nearest(s: State, lat: number, lng: number): Json | null {
  const sorted = HOSPITALS.map((h) => hospitalJson(s, h, { lat, lng })).sort((a, b) => (a['distance_km'] as number) - (b['distance_km'] as number));
  return sorted[0] ?? null;
}
function supportInfo(s: State, u: Urgent): Json {
  const n = u.latitude != null && u.longitude != null ? nearest(s, u.latitude, u.longitude) : null;
  const amb = (n?.['services'] as { key: string; status: string }[] | undefined)?.find((x) => x.key === 'ambulance');
  return { hotline: '190', nearest_hospital: n, transport_available: n ? amb?.status !== 'Unavailable' : null };
}

// ---------------------------------------------------------------- responses
function ok(body: unknown, status = 200): Observable<HttpEvent<unknown>> {
  return of(new HttpResponse({ status, body: JSON.parse(JSON.stringify(body)) })).pipe(delay(120));
}
function fail(status: number, message: string, errors?: Record<string, string[]>, url?: string): Observable<never> {
  return throwError(() => new HttpErrorResponse({ status, statusText: String(status), url, error: { message, ...(errors ? { errors } : {}) } }));
}
function invalid(field: string, message: string): Observable<never> {
  return fail(422, message, { [field]: [message] });
}

function userFromToken(req: HttpRequest<unknown>) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const id = Number(token.replace('demo.', ''));
  return token.startsWith('demo.') ? DEMO_USERS.find((u) => u.id === id) ?? null : null;
}
function userJson(u: (typeof DEMO_USERS)[number]): Json {
  const hosp = HOSPITALS.find((h) => h.id === u.hospital_id);
  return { id: u.id, name: u.name, email: u.email, role: u.role, phone: null, avatar_url: null, locale: 'en', hospital: hosp ? { id: hosp.id, name: hosp.name } : null, doctor_id: u.doctor_id };
}

function triage(message: string): string {
  const t = message.toLowerCase();
  if (TRIAGE_HIGH.some((k) => t.includes(k))) return 'High';
  if (TRIAGE_MEDIUM.some((k) => t.includes(k))) return 'Medium';
  return 'Low';
}

/** Downscale an uploaded photo (re-encoding also strips EXIF/GPS metadata) so it fits in localStorage. */
async function photoToDataUrl(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return null;
  }
}

function aiAnswer(question: string, locale: string): Json {
  const stop = new Set(['the', 'and', 'for', 'with', 'are', 'what', 'which', 'how', 'about', 'from', 'that', 'this', 'options', 'latest', 'guidelines', 'guideline', 'les', 'des', 'pour', 'avec', 'est', 'une', 'quels', 'quelles', 'sont']);
  const terms = question.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter((t) => t.length > 2 && !stop.has(t)) ?? [];
  const scored = CORPUS.map((c) => {
    const body = c.text.toLowerCase();
    const title = c.title.toLowerCase();
    let score = 0;
    for (const t of terms) {
      const stem = t.length >= 5 ? t.slice(0, 5) : t;
      const hits = body.split(stem).length - 1;
      if (hits) score += Math.log(1 + hits);
      if (title.includes(stem)) score += 3;
    }
    return { c, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

  const intro = { en: ['From the MedNexus reference library:', 'No reference passage matches this question. Try rephrasing, or consult the current local guideline.'],
    fr: ["D'après la bibliothèque de références MedNexus :", 'Aucun passage de référence ne correspond. Reformulez la question ou consultez le protocole local en vigueur.'],
    ar: ['من مكتبة مراجع MedNexus:', 'لا يوجد مقطع مرجعي مطابق لهذا السؤال. أعد صياغة السؤال أو راجع البروتوكول المحلي المعتمد.'] }[locale as 'en'] ?? [];
  const disclaimer = { en: 'Decision support only — it does not replace clinical judgement.', fr: 'Aide à la décision uniquement — ne remplace pas le jugement clinique.', ar: 'أداة مساعدة على القرار فقط — لا تحل محل التقدير السريري.' }[locale as 'en'] ?? '';
  const answer = scored.length
    ? [intro[0], ...scored.map(({ c }, i) => `[${i + 1}] ${c.title}: ${c.text.length > 420 ? c.text.slice(0, 420).replace(/\s+\S*$/, '') + '…' : c.text}`)].join('\n\n')
    : intro[1];
  return { answer, mode: 'extractive', disclaimer, sources: scored.map(({ c }) => ({ title: c.title, source: c.source, url: c.url, excerpt: c.text.slice(0, 280) })) };
}

// ---------------------------------------------------------------- router
export function handleDemoRequest(req: HttpRequest<unknown>, apiUrl: string): Observable<HttpEvent<unknown>> {
  return defer(() => route(req, req.url.slice(apiUrl.length).split('?')[0], req.params));
}

function route(req: HttpRequest<unknown>, path: string, params: HttpRequest<unknown>['params']): Observable<HttpEvent<unknown>> {
  const s = load();
  const m = req.method;
  const q = (k: string) => params.get(k) ?? '';
  const body = (req.body ?? {}) as Json;
  const match = (re: RegExp) => path.match(re);
  let r: RegExpMatchArray | null;

  // ---- auth
  if (m === 'POST' && path === '/auth/login') {
    const u = DEMO_USERS.find((x) => x.email === String(body['email'] ?? '').toLowerCase());
    if (!u || body['password'] !== DEMO_PASSWORD) return invalid('email', 'These credentials do not match our records. (Demo: use the accounts shown below, password Password123.)');
    return ok({ token: `demo.${u.id}`, user: userJson(u) });
  }
  if (m === 'POST' && path === '/auth/register') return ok({ message: 'Demo version: account requests are not stored. Use the demo accounts shown on the login page.' }, 201);
  if (m === 'POST' && path === '/auth/forgot-password') return ok({ message: 'Demo version: no e-mail is sent. The demo password is Password123.' });
  if (m === 'POST' && path === '/auth/reset-password') return ok({ message: 'Demo version: passwords cannot be changed.' });
  const user = userFromToken(req);
  if (path === '/auth/me') return user ? ok({ data: userJson(user) }) : fail(401, 'Unauthenticated.');
  if (path === '/auth/logout') return ok({ message: 'Signed out.' });

  // ---- public
  if (m === 'GET' && path === '/specialties') return ok({ data: SPECIALTIES.map((x) => specialtyJson(x.id)) });

  if (m === 'GET' && path === '/hospitals') {
    const lat = Number(q('lat')); const lng = Number(q('lng'));
    const from = q('lat') && q('lng') ? { lat, lng } : undefined;
    const term = q('q').toLowerCase(); const service = q('service'); const status = q('status');
    let list = HOSPITALS.map((h) => hospitalJson(s, h, from))
      .filter((h) => !term || [h['name'], h['district'], h['city']].some((v) => String(v).toLowerCase().includes(term)))
      .filter((h) => !status || h['status'] === status)
      .filter((h) => !service || (h['services'] as { key: string; status: string }[]).find((x) => x.key === service)?.status !== 'Unavailable');
    if (from) list = list.filter((h) => !q('radius_km') || (h['distance_km'] as number) <= Number(q('radius_km'))).sort((a, b) => (a['distance_km'] as number) - (b['distance_km'] as number));
    else list.sort((a, b) => String(a['name']).localeCompare(String(b['name'])));
    return ok({ data: list.slice(0, Number(q('limit')) || 20) });
  }
  if (m === 'GET' && (r = match(/^\/hospitals\/(\d+)$/))) {
    const h = HOSPITALS.find((x) => x.id === Number(r![1]));
    return h ? ok({ data: hospitalJson(s, h) }) : fail(404, 'Not found.');
  }

  if (m === 'GET' && path === '/doctors') {
    const date = q('date') || today(); const time = q('time') || 'any'; const sort = q('sort') || 'earliest'; const term = q('q').toLowerCase();
    const spec = SPECIALTIES.find((x) => x.slug === q('specialty'));
    const list = DOCTORS.filter((d) => (!q('specialty') || d.specialty_id === spec?.id) && (!q('hospital_id') || d.hospital_id === Number(q('hospital_id'))))
      .filter((d) => !term || d.name.toLowerCase().includes(term) || [SPECIALTIES[d.specialty_id - 1].name, SPECIALTIES[d.specialty_id - 1].practitioner].some((v) => v.toLowerCase().includes(term)))
      .map((d) => {
        const free = slotsFor(s, d.id, date).filter((x) => x.available && (time === 'any' || (time === 'morning' ? x.time < '12:00' : x.time >= '12:00')));
        return { ...doctorJson(s, d), available_count: free.length, first_available: free[0]?.time ?? null, next_slots: free.slice(0, 4).map((x) => ({ id: x.id, time: x.time })) };
      });
    const sorters: Record<string, (a: Json, b: Json) => number> = {
      rating: (a, b) => (b['rating'] as number) - (a['rating'] as number),
      experience: (a, b) => (b['experience_years'] as number) - (a['experience_years'] as number),
      name: (a, b) => String(a['name']).localeCompare(String(b['name'])),
      earliest: (a, b) => String(a['first_available'] ?? '99:99').localeCompare(String(b['first_available'] ?? '99:99')),
    };
    list.sort(sorters[sort] ?? sorters['earliest']);
    return ok({ data: list, meta: { date, total_available: list.reduce((n, d) => n + d.available_count, 0) } });
  }
  if (m === 'GET' && (r = match(/^\/doctors\/(\d+)$/))) {
    const d = DOCTORS.find((x) => x.id === Number(r![1]));
    return d ? ok({ data: doctorJson(s, d, true) }) : fail(404, 'Not found.');
  }
  if (m === 'GET' && (r = match(/^\/doctors\/(\d+)\/availability$/))) {
    const id = Number(r[1]); const month = q('month') || today().slice(0, 7);
    const first = parseLocal(`${month}-01`); const days: Record<string, number> = {};
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    for (let i = 1; i <= count; i++) {
      const date = `${month}-${pad(i)}`;
      const n = slotsFor(s, id, date).filter((x) => x.available).length;
      if (n) days[date] = n;
    }
    return ok({ data: { month, days } });
  }
  if (m === 'GET' && (r = match(/^\/doctors\/(\d+)\/slots$/))) return ok({ data: slotsFor(s, Number(r[1]), q('date') || today()) });

  if (m === 'GET' && path === '/slots/summary') {
    const from = q('from') || today(); const days = Number(q('days')) || 7; const time = q('time') || 'any';
    const spec = SPECIALTIES.find((x) => x.slug === q('specialty'));
    const doctors = DOCTORS.filter((d) => (!q('specialty') || d.specialty_id === spec?.id) && (!q('hospital_id') || d.hospital_id === Number(q('hospital_id'))) && (!q('doctor_id') || d.id === Number(q('doctor_id'))));
    return ok({ data: Array.from({ length: days }, (_, i) => {
      const date = addDays(from, i);
      return { date, count: doctors.reduce((n, d) => n + slotsFor(s, d.id, date).filter((x) => x.available && (time === 'any' || (time === 'morning' ? x.time < '12:00' : x.time >= '12:00'))).length, 0) };
    }) });
  }

  if (m === 'POST' && path === '/appointments') {
    const name = String(body['patient_name'] ?? '').trim(); const phone = String(body['patient_phone'] ?? '').trim();
    if (name.length < 2) return invalid('patient_name', 'The patient name field is required.');
    if (!/^[0-9+()\-\s]{6,20}$/.test(phone)) return invalid('patient_phone', 'The patient phone field format is invalid.');
    return book(s, Number(body['slot_id']), Number(body['doctor_id']), { name, phone, email: (body['patient_email'] as string) || null, reason: (body['reason'] as string) || null, type: 'consultation', status: 'Pending' });
  }

  if (m === 'GET' && path === '/articles') {
    const per = Number(q('per_page')) || 10; const page = Number(q('page')) || 1;
    const all = ARTICLES.map(({ days_ago, ...a }) => ({ ...a, published_at: new Date(Date.now() - days_ago * 864e5).toISOString() }));
    return ok({ data: all.slice((page - 1) * per, page * per), meta: { current_page: page, last_page: Math.max(1, Math.ceil(all.length / per)), total: all.length } });
  }

  if (m === 'GET' && path === '/emergency-info') {
    return ok({ data: { hotline: '190', nearest_hospital: q('lat') && q('lng') ? nearest(s, Number(q('lat')), Number(q('lng'))) : null } });
  }

  if (m === 'POST' && path === '/urgent-requests') {
    const form = req.body as FormData;
    const message = String(form.get('message') ?? '').trim();
    if (message.length < 5 || message.length > 500) return invalid('message', 'The message must be between 5 and 500 characters.');
    const lat = form.get('latitude') ? Number(form.get('latitude')) : null;
    const lng = form.get('longitude') ? Number(form.get('longitude')) : null;
    const file = form.get('photo');
    return from((async () => {
      const photo = file instanceof File ? await photoToDataUrl(file) : null;
      const st = load();
      const near = lat != null && lng != null ? nearest(st, lat, lng) : null;
      const u: Urgent = {
        key: st.seq++, id: uuid(), message, priority: triage(message), status: 'pending', latitude: lat, longitude: lng,
        location_label: near ? `Near ${near['district']}` : null, created_at: nowIso(), responded_at: null, photo,
        patient_name: (form.get('patient_name') as string) || null, contact_phone: (form.get('contact_phone') as string) || null,
        assigned_hospital_id: null, responses: [],
      };
      st.urgent.push(u);
      save(st);
      demoEmit('private-staff.urgent', 'urgent.submitted', { request: urgentJson(st, u, true, HOSPITALS[0]) });
      return new HttpResponse({ status: 201, body: { data: urgentJson(st, u), support: supportInfo(st, u) } });
    })());
  }
  if (m === 'GET' && (r = match(/^\/urgent-requests\/([0-9a-f-]{36})$/))) {
    const u = s.urgent.find((x) => x.id === r![1]);
    return u ? ok({ data: urgentJson(s, u), support: supportInfo(s, u) }) : fail(404, 'Not found.');
  }

  // ---- professionals
  if (path.startsWith('/ai/') || path.startsWith('/doctor/') || path.startsWith('/staff/')) {
    if (!user) return fail(401, 'Unauthenticated.');
    if (m === 'POST' && path === '/ai/chat') return ok({ data: aiAnswer(String(body['message'] ?? ''), String(body['locale'] ?? 'en')) }).pipe(delay(400));
    if (path.startsWith('/doctor/') && user.role !== 'doctor') return fail(403, 'You do not have access to this resource.');
    if (path.startsWith('/staff/') && user.role !== 'staff') return fail(403, 'You do not have access to this resource.');
  }

  if (user?.role === 'doctor' && user.doctor_id) {
    const docId = user.doctor_id;
    const mine = (pid: number) => s.appts.some((a) => a.patient_id === pid && a.doctor_id === docId);
    if (m === 'GET' && path === '/doctor/appointments') {
      const date = q('date') || today();
      return ok({ data: s.appts.filter((a) => a.doctor_id === docId && a.status !== 'Cancelled' && a.starts_at.startsWith(date)).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((a) => apptJson(s, a)), meta: { date } });
    }
    if (m === 'PATCH' && (r = match(/^\/doctor\/appointments\/(\d+)$/))) {
      const a = s.appts.find((x) => x.id === Number(r![1]) && x.doctor_id === docId);
      if (!a) return fail(404, 'Not found.');
      if (body['status']) a.status = String(body['status']);
      if ('notes' in body) a.notes = (body['notes'] as string) ?? null;
      save(s);
      return ok({ data: apptJson(s, a) });
    }
    if (m === 'GET' && path === '/doctor/patients') {
      return ok({ data: s.patients.filter((p) => mine(p.id)).sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ id: p.id, name: p.name })) });
    }
    if (m === 'GET' && (r = match(/^\/doctor\/patients\/(\d+)\/history$/))) {
      const p = s.patients.find((x) => x.id === Number(r![1]));
      if (!p || !mine(p.id)) return fail(404, 'Not found.');
      return ok({ data: {
        patient: { id: p.id, name: p.name, email: p.email, phone: p.phone, age: ageOf(p.dob), initials: initials(p.name), gender: p.gender, blood_type: p.blood, allergies: p.allergies, notes: null },
        records: s.records.filter((x) => x.patient_id === p.id).sort((a, b) => b.date.localeCompare(a.date)).map((x) => ({ id: x.id, date: x.date, diagnosis: x.diagnosis, details: x.details, prescription: x.prescription, doctor: DOCTORS.find((d) => d.id === x.doctor_id)?.name ?? null })),
        visits: s.appts.filter((a) => a.patient_id === p.id).sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((a) => apptJson(s, a)),
      } });
    }
    if (m === 'POST' && (r = match(/^\/doctor\/patients\/(\d+)\/records$/))) {
      const pid = Number(r[1]);
      if (!mine(pid)) return fail(404, 'Not found.');
      if (!String(body['diagnosis'] ?? '').trim()) return invalid('diagnosis', 'The diagnosis field is required.');
      const rec: Rec = { id: s.seq++, patient_id: pid, doctor_id: docId, date: today(), diagnosis: String(body['diagnosis']), details: (body['details'] as string) || null, prescription: (body['prescription'] as string) || null };
      s.records.push(rec);
      save(s);
      return ok({ data: rec }, 201);
    }
    if (m === 'GET' && path === '/doctor/slots') return ok({ data: slotsFor(s, docId, q('date') || today()).filter((x) => x.available) });
    if (m === 'POST' && path === '/doctor/follow-ups') {
      const p = s.patients.find((x) => x.id === Number(body['patient_id']));
      if (!p || !mine(p.id)) return fail(422, 'This patient is not in your care.');
      return book(s, Number(body['slot_id']), docId, { name: p.name, phone: p.phone ?? '', email: p.email, reason: (body['reason'] as string) || 'Follow-up', type: 'follow-up', status: 'Confirmed', patientId: p.id });
    }
  }

  if (user?.role === 'staff') {
    const staffHospital = HOSPITALS.find((h) => h.id === user.hospital_id) ?? HOSPITALS[0];
    const find = (k: string) => s.urgent.find((x) => x.key === Number(k));
    if (m === 'GET' && path === '/staff/urgent-requests') {
      const status = q('status') || 'open'; const rank: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
      const list = s.urgent.filter((u) => status === 'all' || (status === 'open' ? u.status !== 'closed' : u.status === status))
        .sort((a, b) => (q('sort') !== 'recent' && rank[a.priority] !== rank[b.priority] ? rank[a.priority] - rank[b.priority] : b.created_at.localeCompare(a.created_at)));
      return ok({ data: list.map((u) => urgentJson(s, u, true, staffHospital)), meta: { open_count: s.urgent.filter((u) => u.status !== 'closed').length } });
    }
    if (m === 'GET' && (r = match(/^\/staff\/urgent-requests\/(\d+)\/photo$/))) {
      const u = find(r[1]);
      if (!u?.photo) return fail(404, 'Not found.');
      return from(fetch(u.photo).then((res) => res.blob()).then((blob) => new HttpResponse({ status: 200, body: blob })));
    }
    if ((r = match(/^\/staff\/urgent-requests\/(\d+)$/))) {
      const u = find(r[1]);
      if (!u) return fail(404, 'Not found.');
      if (m === 'GET' && u.status === 'pending') {
        u.status = 'in_review';
        save(s);
        demoEmit(`urgent.${u.id}`, 'urgent.updated', { request: urgentJson(s, u) });
      }
      if (m === 'PATCH') {
        if (body['priority']) u.priority = String(body['priority']);
        if (body['status']) u.status = String(body['status']);
        save(s);
        demoEmit(`urgent.${u.id}`, 'urgent.updated', { request: urgentJson(s, u) });
        demoEmit('private-staff.urgent', 'urgent.updated', { request: urgentJson(s, u) });
      }
      return ok({ data: urgentJson(s, u, true, staffHospital) });
    }
    if (m === 'POST' && (r = match(/^\/staff\/urgent-requests\/(\d+)\/respond$/))) {
      const u = find(r[1]);
      const hospital = HOSPITALS.find((h) => h.id === Number(body['hospital_id']));
      if (!u) return fail(404, 'Not found.');
      if (!hospital) return invalid('hospital_id', 'The selected hospital is invalid.');
      const minutes = (body['eta_minutes'] as number) ?? (u.latitude != null && u.longitude != null ? eta(haversine(u.latitude, u.longitude, hospital.latitude, hospital.longitude)) : null);
      const services = { ...hospital.services, ...(s.hospitals[hospital.id]?.services ?? {}) };
      const text = String(body['message'] ?? '').trim() || [
        `${hospital.name} has been assigned to your request.`,
        services['ambulance'] !== 'Unavailable' && minutes ? `An ambulance is available in your area. Estimated arrival time: ${minutes}–${minutes + 4} minutes.` : '',
        `If you need immediate hospital care, please head to the Emergency Department at ${hospital.name} (${hospital.address}).`,
      ].filter(Boolean).join(' ');
      u.responses.push({ id: s.seq++, message: text, eta_minutes: minutes, author: user.name, hospital_id: hospital.id, created_at: nowIso() });
      Object.assign(u, { assigned_hospital_id: hospital.id, status: 'responded', responded_at: nowIso() });
      save(s);
      demoEmit(`urgent.${u.id}`, 'urgent.updated', { request: urgentJson(s, u) });
      demoEmit('private-staff.urgent', 'urgent.updated', { request: urgentJson(s, u) });
      return ok({ data: urgentJson(s, u, true, staffHospital) });
    }
    if (m === 'GET' && path === '/staff/hospital') return ok({ data: hospitalJson(s, staffHospital) });
    if (m === 'PATCH' && path === '/staff/hospital/services') {
      const live = (s.hospitals[staffHospital.id] ??= { status: staffHospital.status, services: {} });
      Object.assign(live.services, (body['services'] as Record<string, string>) ?? {});
      if (body['status']) live.status = String(body['status']);
      save(s);
      return ok({ data: hospitalJson(s, staffHospital) });
    }
  }

  return fail(404, `Demo API: no route for ${m} ${path}`);
}

function book(
  s: State, slot: number, doctorId: number,
  p: { name: string; phone: string; email: string | null; reason: string | null; type: string; status: string; patientId?: number },
): Observable<HttpEvent<unknown>> {
  const decoded = decodeSlot(slot);
  if (!decoded || decoded.doctorId !== doctorId) return fail(409, 'This time slot does not exist.');
  const current = slotsFor(s, doctorId, decoded.date).find((x) => x.id === slot);
  if (!current?.available) return throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'This time slot has just been booked. Please choose another one.', code: 'slot_unavailable' } }));

  let patientId = p.patientId;
  if (!patientId) {
    const existing = s.patients.find((x) => (p.email && x.email === p.email) || (!p.email && x.phone === p.phone));
    patientId = existing?.id ?? s.seq++;
    if (!existing) s.patients.push({ id: patientId, name: p.name, email: p.email, phone: p.phone, dob: null, gender: null, blood: null, allergies: null });
  }
  const appt: Appt = {
    id: s.seq++, reference: ref(), slot_id: slot, doctor_id: doctorId, patient_id: patientId, patient_name: p.name, patient_email: p.email,
    patient_phone: p.phone, reason: p.reason, type: p.type, status: p.status, starts_at: `${decoded.date}T${decoded.time}:00`, notes: null,
  };
  s.appts.push(appt);
  save(s);
  demoEmit(`private-doctor.${doctorId}`, 'appointment.booked', { appointment: apptJson(s, appt) });
  return ok({ data: apptJson(s, appt) }, 201);
}
