import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { APP_CONFIG } from './config';
import {
  AiAnswer,
  Appointment,
  Article,
  DayCount,
  Doctor,
  Hospital,
  Paginated,
  PatientHistory,
  Slot,
  Specialty,
  SupportInfo,
  UrgentRequest,
} from './models';

type Params = Record<string, string | number | boolean | null | undefined>;

function toParams(params: Params = {}): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  }
  return p;
}

/** Typed client for the MedNexus Laravel API. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  readonly base = APP_CONFIG.apiUrl;

  private get<T>(path: string, params?: Params): Observable<T> {
    return this.http.get<T>(`${this.base}${path}`, { params: toParams(params) });
  }

  // ---- public (patients) ------------------------------------------------------
  specialties() {
    return this.get<{ data: Specialty[] }>('/specialties').pipe(map((r) => r.data));
  }
  hospitals(params: { lat?: number; lng?: number; radius_km?: number; q?: string; service?: string; status?: string; limit?: number } = {}) {
    return this.get<{ data: Hospital[] }>('/hospitals', params).pipe(map((r) => r.data));
  }
  doctors(params: { specialty?: string; hospital_id?: number | null; date?: string; time?: string; sort?: string; q?: string }) {
    return this.get<{ data: Doctor[]; meta: { date: string; total_available: number } }>('/doctors', params);
  }
  doctor(id: number) {
    return this.get<{ data: Doctor }>(`/doctors/${id}`).pipe(map((r) => r.data));
  }
  availability(doctorId: number, month: string) {
    return this.get<{ data: { month: string; days: Record<string, number> } }>(`/doctors/${doctorId}/availability`, { month }).pipe(
      map((r) => r.data.days),
    );
  }
  doctorSlots(doctorId: number, date: string) {
    return this.get<{ data: Slot[] }>(`/doctors/${doctorId}/slots`, { date }).pipe(map((r) => r.data));
  }
  slotSummary(params: { specialty?: string; hospital_id?: number | null; doctor_id?: number; from: string; days?: number; time?: string }) {
    return this.get<{ data: DayCount[] }>('/slots/summary', params).pipe(map((r) => r.data));
  }
  book(body: { slot_id: number; doctor_id: number; patient_name: string; patient_phone: string; patient_email?: string; reason?: string }) {
    return this.http.post<{ data: Appointment }>(`${this.base}/appointments`, body).pipe(map((r) => r.data));
  }
  articles(perPage = 10, page = 1) {
    return this.get<Paginated<Article>>('/articles', { per_page: perPage, page });
  }
  emergencyInfo(lat?: number, lng?: number) {
    return this.get<{ data: { hotline: string; nearest_hospital: Hospital | null } }>('/emergency-info', { lat, lng }).pipe(map((r) => r.data));
  }
  createUrgent(form: FormData) {
    return this.http.post<{ data: UrgentRequest; support: SupportInfo }>(`${this.base}/urgent-requests`, form);
  }
  urgent(publicId: string) {
    return this.get<{ data: UrgentRequest; support: SupportInfo }>(`/urgent-requests/${publicId}`);
  }

  // ---- doctor -----------------------------------------------------------------
  myAppointments(date: string) {
    return this.get<{ data: Appointment[] }>('/doctor/appointments', { date }).pipe(map((r) => r.data));
  }
  updateAppointment(id: number, body: { status?: string; notes?: string }) {
    return this.http.patch<{ data: Appointment }>(`${this.base}/doctor/appointments/${id}`, body).pipe(map((r) => r.data));
  }
  myPatients() {
    return this.get<{ data: { id: number; name: string }[] }>('/doctor/patients').pipe(map((r) => r.data));
  }
  patientHistory(patientId: number) {
    return this.get<{ data: PatientHistory }>(`/doctor/patients/${patientId}/history`).pipe(map((r) => r.data));
  }
  addRecord(patientId: number, body: { diagnosis: string; details?: string; prescription?: string }) {
    return this.http.post(`${this.base}/doctor/patients/${patientId}/records`, body);
  }
  mySlots(date: string) {
    return this.get<{ data: Slot[] }>('/doctor/slots', { date }).pipe(map((r) => r.data));
  }
  followUp(body: { patient_id: number; slot_id: number; reason?: string }) {
    return this.http.post<{ data: Appointment }>(`${this.base}/doctor/follow-ups`, body).pipe(map((r) => r.data));
  }

  // ---- staff ------------------------------------------------------------------
  urgentQueue(sort: 'urgency' | 'recent', status = 'open') {
    return this.get<{ data: UrgentRequest[]; meta: { open_count: number } }>('/staff/urgent-requests', { sort, status });
  }
  urgentDetail(key: number) {
    return this.get<{ data: UrgentRequest }>(`/staff/urgent-requests/${key}`).pipe(map((r) => r.data));
  }
  updateUrgent(key: number, body: { priority?: string; status?: string }) {
    return this.http.patch<{ data: UrgentRequest }>(`${this.base}/staff/urgent-requests/${key}`, body).pipe(map((r) => r.data));
  }
  respondUrgent(key: number, body: { hospital_id: number; message?: string; eta_minutes?: number }) {
    return this.http.post<{ data: UrgentRequest }>(`${this.base}/staff/urgent-requests/${key}/respond`, body).pipe(map((r) => r.data));
  }
  urgentPhoto(url: string) {
    return this.http.get(url, { responseType: 'blob' });
  }
  myHospital() {
    return this.get<{ data: Hospital }>('/staff/hospital').pipe(map((r) => r.data));
  }
  updateServices(body: { services?: Record<string, string>; status?: string; emergency_beds_available?: number }) {
    return this.http.patch<{ data: Hospital }>(`${this.base}/staff/hospital/services`, body).pipe(map((r) => r.data));
  }

  // ---- AI ---------------------------------------------------------------------
  askAi(message: string, history: { role: string; content: string }[], locale: string) {
    return this.http.post<{ data: AiAnswer }>(`${this.base}/ai/chat`, { message, history, locale }).pipe(map((r) => r.data));
  }
}
