<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Article;
use App\Models\Doctor;
use App\Models\Hospital;
use App\Models\MedicalRecord;
use App\Models\Patient;
use App\Models\Slot;
use App\Models\UrgentRequest;
use App\Models\User;
use App\Services\SlotService;
use Illuminate\Database\Seeder;

/**
 * Demo accounts, slots, appointments, medical history, urgent requests and articles.
 * All data is illustrative.
 */
class DemoDataSeeder extends Seeder
{
    public function run(SlotService $slotService): void
    {
        $riverside = Hospital::where('slug', 'riverside-medical-center')->firstOrFail();
        $sarah = Doctor::where('name', 'Dr. Sarah Mitchell')->firstOrFail();

        // ---- Demo accounts -------------------------------------------------
        $doctorUser = User::updateOrCreate(['email' => 'doctor@mednexus.test'], [
            'name' => $sarah->name, 'password' => 'Password123', 'role' => User::ROLE_DOCTOR,
            'hospital_id' => $riverside->id, 'is_active' => true, 'email_verified_at' => now(),
        ]);
        $sarah->update(['user_id' => $doctorUser->id]);

        $nadia = Doctor::where('name', 'Dr. Nadia Chaabane')->first();
        if ($nadia) {
            $u = User::updateOrCreate(['email' => 'pediatrics@mednexus.test'], [
                'name' => $nadia->name, 'password' => 'Password123', 'role' => User::ROLE_DOCTOR,
                'hospital_id' => $nadia->hospital_id, 'is_active' => true, 'email_verified_at' => now(),
            ]);
            $nadia->update(['user_id' => $u->id]);
        }

        User::updateOrCreate(['email' => 'staff@mednexus.test'], [
            'name' => 'Alex Martin', 'password' => 'Password123', 'role' => User::ROLE_STAFF,
            'hospital_id' => $riverside->id, 'is_active' => true, 'email_verified_at' => now(),
        ]);

        // ---- Slots ---------------------------------------------------------
        Doctor::query()->each(fn (Doctor $d) => $slotService->generateForDoctor($d, now()->startOfDay(), (int) config('mednexus.slot_days_ahead')));

        // ---- Today's patients for Dr. Sarah Mitchell (matches the design) ---
        $todayPatients = [
            ['Sarah Mbarek', '09:00', 'Follow-up - Hypertension', Appointment::CONFIRMED, '1971-04-12', 'F', 'A+', [
                ['-3 months', 'Essential hypertension', 'BP 148/92 mmHg. Lifestyle advice given.', 'Amlodipine 5 mg once daily'],
                ['-6 weeks', 'Hypertension follow-up', 'BP stabilised at 128/82 mmHg. Good adherence.', 'Continue Amlodipine 5 mg'],
            ]],
            ['Ahmed Himida', '09:40', 'Initial Consultation', Appointment::PENDING, '1987-09-03', 'M', 'O+', [
                ['-2 weeks', 'Referral: exertional chest tightness', 'Referred by GP. Resting ECG normal. Stress test requested.', null],
            ]],
            ['Karim Ayari', '10:20', 'Check-up', Appointment::CONFIRMED, '1980-01-27', 'M', 'B+', [
                ['-7 months', 'Annual cardiovascular screening', 'LDL 3.6 mmol/L. Dietary counselling.', null],
            ]],
            ['Lina Essebai', '11:00', 'Follow-up - Diabetes', Appointment::CONFIRMED, '1965-06-18', 'F', 'A-', [
                ['-1 year', 'Type 2 diabetes mellitus', 'HbA1c 7.9 %. Started Metformin.', 'Metformin 500 mg twice daily'],
                ['-3 months', 'Diabetes follow-up', 'HbA1c down to 6.8 %. Reviewing nutrition plan.', 'Metformin 1 g twice daily'],
            ]],
        ];

        foreach ($todayPatients as [$name, $time, $reason, $status, $dob, $gender, $blood, $records]) {
            $patient = Patient::updateOrCreate(['email' => strtolower(str_replace(' ', '.', $name)).'@example.test'], [
                'name' => $name, 'phone' => '+216 55 '.random_int(100, 999).' '.random_int(100, 999),
                'date_of_birth' => $dob, 'gender' => $gender, 'blood_type' => $blood,
            ]);
            if ($patient->medicalRecords()->doesntExist()) {
                foreach ($records as [$when, $diagnosis, $details, $prescription]) {
                    MedicalRecord::create([
                        'patient_id' => $patient->id, 'doctor_id' => $sarah->id, 'recorded_on' => now()->modify($when)->toDateString(),
                        'diagnosis' => $diagnosis, 'details' => $details, 'prescription' => $prescription,
                    ]);
                }
            }

            // Seed directly (the slot may already be in the past today); SlotService::book() is the API path.
            $start = now()->setTimeFromTimeString($time);
            $slot = Slot::firstOrCreate(
                ['doctor_id' => $sarah->id, 'starts_at' => $start->format('Y-m-d H:i:s')],
                ['ends_at' => $start->copy()->addMinutes(20)->format('Y-m-d H:i:s'), 'status' => Slot::AVAILABLE],
            );
            if (! Appointment::where('slot_id', $slot->id)->where('status', '!=', Appointment::CANCELLED)->exists()) {
                $slot->update(['status' => Slot::BOOKED]);
                Appointment::create([
                    'slot_id' => $slot->id, 'doctor_id' => $sarah->id, 'patient_id' => $patient->id,
                    'patient_name' => $patient->name, 'patient_email' => $patient->email, 'patient_phone' => $patient->phone,
                    'reason' => $reason, 'type' => str_starts_with($reason, 'Follow-up') ? 'follow-up' : 'consultation',
                    'status' => $status, 'starts_at' => $slot->starts_at,
                ]);
            }
        }

        // ---- Make availability look realistic: book ~25 % of upcoming slots --
        if (Appointment::count() < 50) {
            $names = ['Mariem Jlassi', 'Hatem Riahi', 'Emma Laurent', 'Yassine Dridi', 'Olfa Mejri', 'Noah Petit', 'Rim Ayadi', 'Bilel Sassi'];
            Slot::query()->bookable()->where('starts_at', '<', now()->addDays(14))->inRandomOrder()->limit(400)->get()
                ->each(function (Slot $slot, int $i) use ($names) {
                    if ($i % 4 !== 0) {
                        return;
                    }
                    $slot->update(['status' => Slot::BOOKED]);
                    Appointment::create([
                        'slot_id' => $slot->id, 'doctor_id' => $slot->doctor_id,
                        'patient_name' => $names[$i % count($names)], 'patient_phone' => '+216 50 000 '.str_pad((string) $i, 3, '0', STR_PAD_LEFT),
                        'reason' => 'Consultation', 'status' => $i % 3 ? Appointment::CONFIRMED : Appointment::PENDING,
                        'starts_at' => $slot->starts_at,
                    ]);
                });
        }

        // ---- Urgent requests (matches the staff dashboard design) -----------
        if (UrgentRequest::count() === 0) {
            $urgent = [
                ['Ahmed Ben Ali', 'Broken leg after an accident, I cannot stand up. I need an ambulance.', 'High', 2, 36.8402, 10.1712, 'Riverside'],
                ['Fatma Trabelsi', 'Severe abdominal pain since this morning, getting worse.', 'Medium', 5, 36.8251, 10.1489, 'Riverside'],
                ['Mohamed Gharbi', 'High fever (39 °C) since yesterday evening.', 'Low', 10, 36.8113, 10.1934, 'Riverside'],
            ];
            foreach ($urgent as [$name, $message, $priority, $minutesAgo, $lat, $lng, $label]) {
                $r = new UrgentRequest([
                    'patient_name' => $name, 'contact_phone' => '+216 22 '.random_int(100, 999).' '.random_int(100, 999),
                    'message' => $message, 'priority' => $priority, 'status' => 'pending',
                    'latitude' => $lat, 'longitude' => $lng, 'location_label' => $label,
                ]);
                $r->created_at = now()->subMinutes($minutesAgo);
                $r->updated_at = $r->created_at;
                $r->save();
            }
        }

        // ---- Research & articles (links to public WHO fact sheets) ----------
        $articles = [
            ['COVID-19: key facts, symptoms and prevention', 'Virology', 'virology', 2, 'coronavirus-disease-(covid-19)'],
            ['Cardiovascular diseases: risk factors and prevention', 'Cardiology', 'cardiology', 3, 'cardiovascular-diseases-(cvds)'],
            ['Pneumonia: causes, treatment and prevention', 'Respiratory', 'respiratory', 5, 'pneumonia'],
            ['Hypertension: diagnosis and treatment overview', 'Cardiology', 'cardiology', 8, 'hypertension'],
            ['Diabetes: global burden and management', 'Endocrinology', 'endocrinology', 11, 'diabetes'],
            ['Asthma: symptoms, triggers and care', 'Respiratory', 'respiratory', 14, 'asthma'],
            ['Seasonal influenza: key facts', 'Virology', 'virology', 18, 'influenza-(seasonal)'],
            ['Obesity and overweight: key facts', 'Nutrition', 'general', 21, 'obesity-and-overweight'],
        ];
        foreach ($articles as [$title, $category, $theme, $daysAgo, $slug]) {
            Article::updateOrCreate(['title' => $title], [
                'source' => 'World Health Organization',
                'url' => 'https://www.who.int/news-room/fact-sheets/detail/'.$slug,
                'category' => $category,
                'theme' => $theme,
                'summary' => 'WHO fact sheet — reference reading for clinicians.',
                'published_at' => now()->subDays($daysAgo),
            ]);
        }

        $slotService->invalidateCache();
    }
}
