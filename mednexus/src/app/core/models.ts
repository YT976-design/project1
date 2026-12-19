export type Role = 'doctor' | 'staff';
export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed';
export type Priority = 'High' | 'Medium' | 'Low';
export type Availability = 'Available' | 'Limited' | 'Full' | 'Unavailable';
export type UrgentStatus = 'pending' | 'in_review' | 'responded' | 'closed';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  avatar_url: string | null;
  locale: string;
  hospital: { id: number; name: string } | null;
  doctor_id: number | null;
}

export interface Specialty {
  id: number;
  slug: string;
  name: string;
  practitioner: string;
  tagline: string | null;
  icon: string | null;
  featured: boolean;
  doctors_count?: number;
}

export interface HospitalService {
  key: string;
  label: string;
  status: Availability;
}

export interface Hospital {
  id: number;
  name: string;
  slug: string;
  address: string | null;
  district: string | null;
  city: string | null;
  phone: string | null;
  latitude: number;
  longitude: number;
  status: Availability;
  emergency_beds_total: number;
  emergency_beds_available: number;
  services: HospitalService[];
  distance_km?: number;
  eta_minutes?: number;
}

export interface Review {
  id: number;
  author_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface Doctor {
  id: number;
  name: string;
  title: string | null;
  photo_url: string | null;
  room: string | null;
  floor: string | null;
  wing: string | null;
  bio: string | null;
  quote: string | null;
  education: string | null;
  experience_years: number;
  languages: string[];
  rating: number;
  reviews_count: number;
  patients_count: number;
  verified: boolean;
  specialty?: Specialty;
  hospital?: Hospital;
  reviews?: Review[];
  available_count?: number;
  first_available?: string | null;
  next_slots?: { id: number; time: string }[];
}

export interface Slot {
  id: number;
  doctor_id: number;
  starts_at: string;
  ends_at: string;
  time: string;
  end_time: string;
  status: 'available' | 'booked' | 'blocked';
  available: boolean;
}

export interface DayCount {
  date: string;
  count: number;
}

export interface Appointment {
  id: number;
  reference: string;
  status: AppointmentStatus;
  type: 'consultation' | 'follow-up';
  reason: string | null;
  starts_at: string;
  date: string;
  time: string;
  patient_id: number | null;
  patient_name: string;
  patient_initials: string;
  patient_email: string | null;
  patient_phone: string | null;
  notes: string | null;
  doctor?: { id: number; name: string; title: string | null; hospital: { id: number; name: string; address: string | null } | null };
  patient?: { id: number; age: number | null; gender: string | null } | null;
}

export interface MedicalRecord {
  id: number;
  date: string;
  diagnosis: string;
  details: string | null;
  prescription: string | null;
  doctor: string | null;
}

export interface PatientHistory {
  patient: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    age: number | null;
    initials: string;
    gender: string | null;
    blood_type: string | null;
    allergies: string | null;
    notes: string | null;
  };
  records: MedicalRecord[];
  visits: Appointment[];
}

export interface UrgentResponse {
  id: number;
  message: string;
  eta_minutes: number | null;
  author: string;
  hospital: string | null;
  created_at: string;
}

export interface UrgentRequest {
  id: string; // public UUID
  key?: number; // numeric id (staff only)
  message: string;
  priority: Priority;
  status: UrgentStatus;
  latitude: number | null;
  longitude: number | null;
  location_label: string | null;
  created_at: string;
  responded_at: string | null;
  has_photo: boolean;
  assigned_hospital?: Hospital | null;
  responses?: UrgentResponse[];
  // staff-only
  patient_name?: string | null;
  contact_phone?: string | null;
  distance_km?: number;
  photo_url?: string | null;
  photo_thumb_url?: string | null;
  latest_response?: string | null;
}

export interface SupportInfo {
  hotline: string;
  nearest_hospital: Hospital | null;
  transport_available: boolean | null;
}

export interface Article {
  id: number;
  title: string;
  source: string;
  url: string | null;
  category: string;
  theme: string;
  summary: string | null;
  published_at: string;
}

export interface AiSource {
  title: string;
  source: string;
  url: string | null;
  excerpt: string;
}

export interface AiAnswer {
  answer: string;
  mode: 'llm' | 'extractive';
  sources: AiSource[];
  disclaimer: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: AiSource[];
  disclaimer?: string;
  error?: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
}
