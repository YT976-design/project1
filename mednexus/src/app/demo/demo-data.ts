/**
 * Illustrative data for the browser-only demo (GitHub Pages).
 * Mirrors mednexus-backend/database/seeders so both versions look the same.
 */

export const SERVICE_LABELS: Record<string, string> = {
  ambulance: 'Ambulance 24/7',
  irm: 'IRM',
  scanner: 'Scanner (CT)',
  laboratory: 'Laboratory Tests',
  emergency_beds: 'Emergency Beds',
};

const ALL = { ambulance: 'Available', irm: 'Available', scanner: 'Available', laboratory: 'Available', emergency_beds: 'Available' };

export interface DemoHospital {
  id: number;
  name: string;
  slug: string;
  address: string;
  district: string;
  city: string;
  phone: string;
  latitude: number;
  longitude: number;
  status: string;
  emergency_beds_total: number;
  emergency_beds_available: number;
  services: Record<string, string>;
}

const h = (
  id: number, name: string, street: string, district: string, lat: number, lng: number, status: string,
  beds: number, free: number, services: Record<string, string>,
): DemoHospital => ({
  id, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
  address: `${street}, ${district}`, district, city: 'Tunis', phone: `+216 71 ${100 + id * 37} ${200 + id * 53}`,
  latitude: lat, longitude: lng, status, emergency_beds_total: beds, emergency_beds_available: free, services: { ...ALL, ...services },
});

export const HOSPITALS: DemoHospital[] = [
  h(1, 'Riverside Medical Center', '24 Willow Street', 'Riverside', 36.819, 10.166, 'Available', 24, 9, {}),
  h(2, 'Central Hospital', '8 Avenue Centrale', 'City Centre', 36.799, 10.18, 'Available', 30, 12, { irm: 'Limited' }),
  h(3, 'City General Hospital', '112 North Avenue', 'Oak Quarter', 36.838, 10.2, 'Limited', 18, 2, { emergency_beds: 'Limited', irm: 'Unavailable' }),
  h(4, 'Lakeside Clinic', '3 Lakeshore Drive', 'Lakeside', 36.832, 10.233, 'Available', 10, 6, { irm: 'Unavailable', scanner: 'Limited' }),
  h(5, "Northgate Children's Hospital", '45 Park Lane', 'Northgate', 36.852, 10.195, 'Available', 16, 7, { scanner: 'Limited' }),
  h(6, 'Harbor Heart Institute', '9 Harbor Road', 'Harbor', 36.815, 10.27, 'Limited', 12, 1, { emergency_beds: 'Limited', laboratory: 'Limited' }),
  h(7, 'Westfield Orthopedic & Trauma Center', '77 Elm Gardens', 'Westfield', 36.785, 10.13, 'Available', 20, 8, {}),
  h(8, 'Bayview Polyclinic', '15 Coast Boulevard', 'Bayview', 36.865, 10.32, 'Full', 8, 0, { emergency_beds: 'Unavailable', ambulance: 'Limited', irm: 'Unavailable' }),
];

export const SPECIALTIES = [
  ['cardiology', 'Cardiology', 'Cardiologist', 'Heart health', 'heart-pulse', true],
  ['general', 'General medicine', 'General practitioner', 'Everyday care', 'stethoscope', true],
  ['neurology', 'Neurology', 'Neurologist', 'Brain & nerves', 'brain', true],
  ['dentistry', 'Dentistry', 'Dentist', 'Oral health', 'smile', true],
  ['pediatrics', 'Pediatrics', 'Pediatrician', "Children's health", 'baby', true],
  ['orthopedics', 'Orthopedics', 'Orthopedist', 'Bones & joints', 'bone', true],
  ['dermatology', 'Dermatology', 'Dermatologist', 'Skin health', 'scan-face', true],
  ['ophthalmology', 'Ophthalmology', 'Ophthalmologist', 'Eyes & vision', 'eye', false],
  ['gynecology', 'Gynecology', 'Gynecologist', "Women's health", 'flower', false],
  ['pulmonology', 'Pulmonology', 'Pulmonologist', 'Lungs & breathing', 'wind', false],
  ['endocrinology', 'Endocrinology', 'Endocrinologist', 'Hormones & diabetes', 'droplet', false],
  ['psychiatry', 'Psychiatry', 'Psychiatrist', 'Mental health', 'brain-circuit', false],
].map(([slug, name, practitioner, tagline, icon, featured], i) => ({
  id: i + 1, slug: slug as string, name: name as string, practitioner: practitioner as string,
  tagline: tagline as string, icon: icon as string, featured: featured as boolean,
}));

type DoctorRow = [string, string, string, string, string, string, string, number, string[], number, number, number, string];

const DOCTOR_ROWS: DoctorRow[] = [
  ['Dr. Sarah Mitchell', 'cardiology', 'riverside-medical-center', 'Consultant cardiologist', '204', '2', 'Cardiology wing', 15, ['English', 'French'], 4.8, 248, 12000, 'Harvard Medical School'],
  ['Dr. James Wilson', 'cardiology', 'riverside-medical-center', 'Consultant cardiologist', '208', '2', 'Cardiology wing', 12, ['English'], 4.7, 192, 9500, 'University of Edinburgh'],
  ['Dr. Aisha Rahman', 'cardiology', 'riverside-medical-center', 'Cardiologist', '212', '2', 'Cardiology wing', 8, ['English', 'Arabic', 'French'], 4.9, 131, 5200, 'Faculty of Medicine of Tunis'],
  ['Dr. Youssef Haddad', 'cardiology', 'harbor-heart-institute', 'Interventional cardiologist', '110', '1', 'Heart unit', 18, ['Arabic', 'French', 'English'], 4.6, 310, 15000, 'Université Paris Cité'],
  ['Dr. Leila Ben Salem', 'general', 'central-hospital', 'General practitioner', '015', 'G', 'Outpatients', 10, ['Arabic', 'French'], 4.7, 420, 18000, 'Faculty of Medicine of Sousse'],
  ['Dr. Marc Laurent', 'general', 'riverside-medical-center', 'General practitioner', '021', 'G', 'Outpatients', 22, ['French', 'English'], 4.5, 512, 26000, 'Université de Lyon'],
  ['Dr. Nour Jaziri', 'general', 'bayview-polyclinic', 'Family physician', '004', 'G', 'Family care', 6, ['Arabic', 'French', 'English'], 4.8, 96, 3100, 'Faculty of Medicine of Monastir'],
  ['Dr. Karim Mansour', 'neurology', 'city-general-hospital', 'Consultant neurologist', '305', '3', 'Neuroscience wing', 16, ['Arabic', 'French'], 4.6, 175, 8000, 'Faculty of Medicine of Tunis'],
  ['Dr. Elena Rossi', 'neurology', 'central-hospital', 'Neurologist', '318', '3', 'Neuroscience wing', 9, ['English', 'Italian', 'French'], 4.7, 88, 3600, 'University of Milan'],
  ['Dr. Sami Trabelsi', 'dentistry', 'lakeside-clinic', 'Dental surgeon', '012', 'G', 'Dental care', 11, ['Arabic', 'French'], 4.8, 264, 7400, 'Faculty of Dental Medicine of Monastir'],
  ['Dr. Hana Kefi', 'dentistry', 'bayview-polyclinic', 'Orthodontist', '010', 'G', 'Dental care', 7, ['Arabic', 'French', 'English'], 4.9, 143, 4100, 'Faculty of Dental Medicine of Monastir'],
  ['Dr. Nadia Chaabane', 'pediatrics', 'northgate-children-s-hospital', 'Consultant pediatrician', '101', '1', "Children's wing", 14, ['Arabic', 'French', 'English'], 4.9, 356, 11000, 'Faculty of Medicine of Tunis'],
  ['Dr. Thomas Grant', 'pediatrics', 'northgate-children-s-hospital', 'Pediatrician', '106', '1', "Children's wing", 9, ['English', 'French'], 4.7, 122, 5600, "King's College London"],
  ['Dr. Mehdi Khelifi', 'orthopedics', 'westfield-orthopedic-trauma-center', 'Orthopedic surgeon', '220', '2', 'Trauma wing', 17, ['Arabic', 'French'], 4.6, 201, 9000, 'Faculty of Medicine of Sfax'],
  ['Dr. Claire Dubois', 'orthopedics', 'westfield-orthopedic-trauma-center', 'Sports medicine orthopedist', '224', '2', 'Trauma wing', 11, ['French', 'English'], 4.8, 154, 6200, 'Université de Bordeaux'],
  ['Dr. Ines Bouazizi', 'dermatology', 'lakeside-clinic', 'Dermatologist', '030', 'G', 'Skin clinic', 8, ['Arabic', 'French'], 4.7, 189, 6800, 'Faculty of Medicine of Tunis'],
  ['Dr. Omar Farouk', 'dermatology', 'central-hospital', 'Consultant dermatologist', '140', '1', 'Skin clinic', 19, ['Arabic', 'English'], 4.5, 230, 10400, 'Cairo University'],
  ['Dr. Amel Gharsalli', 'ophthalmology', 'city-general-hospital', 'Ophthalmologist', '250', '2', 'Eye clinic', 13, ['Arabic', 'French'], 4.6, 140, 7000, 'Faculty of Medicine of Tunis'],
  ['Dr. Sophie Martin', 'gynecology', 'riverside-medical-center', 'Obstetrician-gynecologist', '150', '1', "Women's health", 12, ['French', 'English'], 4.8, 205, 8200, 'Université de Montpellier'],
  ['Dr. Walid Hamdi', 'pulmonology', 'central-hospital', 'Pulmonologist', '330', '3', 'Respiratory unit', 15, ['Arabic', 'French'], 4.6, 118, 6900, 'Faculty of Medicine of Sousse'],
  ['Dr. Rania Saidi', 'endocrinology', 'riverside-medical-center', 'Endocrinologist', '160', '1', 'Diabetes centre', 10, ['Arabic', 'French', 'English'], 4.7, 99, 4300, 'Faculty of Medicine of Tunis'],
  ['Dr. David Cohen', 'psychiatry', 'lakeside-clinic', 'Psychiatrist', '040', 'G', 'Wellbeing centre', 20, ['English', 'French'], 4.6, 87, 3900, 'McGill University'],
];

const QUOTES = [
  'Dedicated to providing the best care with a patient-centered approach.',
  'Listening first is the most important part of good medicine.',
  'Prevention and clear explanations make every treatment better.',
];
const FOCUS: Record<string, string> = {
  cardiology: 'preventive care and advanced cardiac treatments',
  general: 'chronic disease follow-up and family health',
  neurology: 'headaches, epilepsy and stroke prevention',
  dentistry: 'preventive dentistry and minimally invasive care',
  pediatrics: 'child development, vaccination and acute care',
  orthopedics: 'sports injuries and joint preservation',
  dermatology: 'skin cancer screening and chronic skin conditions',
};
const COMMENTS = [
  'Very attentive and took the time to explain everything.',
  'Punctual, kind and professional. Highly recommended.',
  'Clear explanations and a thorough examination.',
  'The appointment ran on time and I felt listened to.',
];
const AUTHORS = ['Amira B.', 'John D.', 'Salma K.', 'Rami T.', 'Emma L.', 'Hichem M.'];

export const DOCTORS = DOCTOR_ROWS.map(([name, spec, hosp, title, room, floor, wing, years, languages, rating, reviews, patients, education], i) => {
  const specialty = SPECIALTIES.find((s) => s.slug === spec)!;
  return {
    id: i + 1,
    name, title, room, floor, wing, education, languages, rating,
    specialty_id: specialty.id,
    hospital_id: HOSPITALS.find((x) => x.slug === hosp)?.id ?? 1,
    experience_years: years,
    reviews_count: reviews,
    patients_count: patients,
    verified: true,
    photo_url: null,
    quote: QUOTES[i % QUOTES.length],
    bio: `Specialized in ${specialty.name.toLowerCase()} with a focus on ${FOCUS[spec] ?? 'comprehensive, coordinated care'}. ${years} years of clinical experience and a patient-centered, evidence-based approach.`,
    reviews: [0, 1, 2].map((k) => ({
      id: i * 3 + k + 1,
      author_name: AUTHORS[(i + k) % AUTHORS.length],
      rating: k === 2 ? 4 : 5,
      comment: COMMENTS[(i + k) % COMMENTS.length],
      days_ago: (i + 1) * (k + 2),
    })),
  };
});
export type DemoDoctor = (typeof DOCTORS)[number];

/** Patients seen today by Dr. Sarah Mitchell (doctor 1) — matches the design. */
export const TODAY_PATIENTS = [
  { name: 'Sarah Mbarek', time: '09:00', reason: 'Follow-up - Hypertension', status: 'Confirmed', dob: '1971-04-12', gender: 'F', blood: 'A+', records: [
    [-90, 'Essential hypertension', 'BP 148/92 mmHg. Lifestyle advice given.', 'Amlodipine 5 mg once daily'],
    [-42, 'Hypertension follow-up', 'BP stabilised at 128/82 mmHg. Good adherence.', 'Continue Amlodipine 5 mg'],
  ] },
  { name: 'Ahmed Himida', time: '09:40', reason: 'Initial Consultation', status: 'Pending', dob: '1987-09-03', gender: 'M', blood: 'O+', records: [
    [-14, 'Referral: exertional chest tightness', 'Referred by GP. Resting ECG normal. Stress test requested.', null],
  ] },
  { name: 'Karim Ayari', time: '10:20', reason: 'Check-up', status: 'Confirmed', dob: '1980-01-27', gender: 'M', blood: 'B+', records: [
    [-210, 'Annual cardiovascular screening', 'LDL 3.6 mmol/L. Dietary counselling.', null],
  ] },
  { name: 'Lina Essebai', time: '11:00', reason: 'Follow-up - Diabetes', status: 'Confirmed', dob: '1965-06-18', gender: 'F', blood: 'A-', records: [
    [-365, 'Type 2 diabetes mellitus', 'HbA1c 7.9 %. Started Metformin.', 'Metformin 500 mg twice daily'],
    [-90, 'Diabetes follow-up', 'HbA1c down to 6.8 %. Reviewing nutrition plan.', 'Metformin 1 g twice daily'],
  ] },
] as const;

export const URGENT_SEED = [
  ['Ahmed Ben Ali', 'Broken leg after an accident, I cannot stand up. I need an ambulance.', 'High', 2, 36.8402, 10.1712],
  ['Fatma Trabelsi', 'Severe abdominal pain since this morning, getting worse.', 'Medium', 5, 36.8251, 10.1489],
  ['Mohamed Gharbi', 'High fever (39 °C) since yesterday evening.', 'Low', 10, 36.8113, 10.1934],
] as const;

export const ARTICLES = [
  ['COVID-19: key facts, symptoms and prevention', 'Virology', 'virology', 2, 'coronavirus-disease-(covid-19)'],
  ['Cardiovascular diseases: risk factors and prevention', 'Cardiology', 'cardiology', 3, 'cardiovascular-diseases-(cvds)'],
  ['Pneumonia: causes, treatment and prevention', 'Respiratory', 'respiratory', 5, 'pneumonia'],
  ['Hypertension: diagnosis and treatment overview', 'Cardiology', 'cardiology', 8, 'hypertension'],
  ['Diabetes: global burden and management', 'Endocrinology', 'endocrinology', 11, 'diabetes'],
  ['Asthma: symptoms, triggers and care', 'Respiratory', 'respiratory', 14, 'asthma'],
  ['Seasonal influenza: key facts', 'Virology', 'virology', 18, 'influenza-(seasonal)'],
  ['Obesity and overweight: key facts', 'Nutrition', 'general', 21, 'obesity-and-overweight'],
].map(([title, category, theme, daysAgo, slug], i) => ({
  id: i + 1, title: title as string, category: category as string, theme: theme as string, days_ago: daysAgo as number,
  source: 'World Health Organization', url: `https://www.who.int/news-room/fact-sheets/detail/${slug}`,
  summary: 'WHO fact sheet — reference reading for clinicians.',
}));

export const DEMO_USERS = [
  { id: 1, name: 'Dr. Sarah Mitchell', email: 'doctor@mednexus.test', role: 'doctor' as const, hospital_id: 1, doctor_id: 1 },
  { id: 2, name: 'Dr. Nadia Chaabane', email: 'pediatrics@mednexus.test', role: 'doctor' as const, hospital_id: 5, doctor_id: 12 },
  { id: 3, name: 'Alex Martin', email: 'staff@mednexus.test', role: 'staff' as const, hospital_id: 1, doctor_id: null },
];
export const DEMO_PASSWORD = 'Password123';

/** Working hours by JS weekday (0 = Sunday). */
export const WORKING_HOURS: Record<number, [string, string][]> = {
  1: [['09:00', '12:00'], ['14:00', '17:00']],
  2: [['09:00', '12:00'], ['14:00', '17:00']],
  3: [['09:00', '12:00'], ['14:00', '17:00']],
  4: [['09:00', '12:00'], ['14:00', '17:00']],
  5: [['09:00', '12:00'], ['14:00', '16:00']],
  6: [['09:00', '12:00']],
};

export const TRIAGE_HIGH = ['chest pain', 'heart attack', 'not breathing', "can't breathe", 'cannot breathe', 'unconscious', 'stroke', 'seizure',
  'severe bleeding', 'bleeding heavily', 'broken', 'fracture', 'accident', 'overdose', 'suicid', 'choking', 'severe burn', 'burned', 'burnt',
  'poison', 'paralys', 'cardiac arrest', 'collapsed', 'ambulance', 'douleur thoracique', 'crise cardiaque', 'inconscient', 'avc', 'convulsion',
  'hémorragie', 'cassé', 'étouff', 'brûlure', 'empoisonn', 'ne respire', 'ألم في الصدر', 'نوبة قلبية', 'فاقد الوعي', 'جلطة', 'نزيف', 'كسر', 'حادث',
  'اختناق', 'حروق', 'تسمم', 'إسعاف'];
export const TRIAGE_MEDIUM = ['severe', 'abdominal', 'vomit', 'dizz', 'faint', 'asthma', 'allergic', 'swelling', 'infection', 'pregnan', 'migraine',
  'dehydrat', 'pain', 'sévère', 'abdomin', 'vomiss', 'vertige', 'évanoui', 'asthme', 'allergi', 'enceinte', 'douleur', 'ألم', 'قيء', 'دوار', 'ربو',
  'حساسية', 'حامل', 'إغماء'];
