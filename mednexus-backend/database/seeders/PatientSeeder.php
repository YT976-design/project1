<?php

namespace Database\Seeders;

use App\Models\Doctor;
use App\Models\Patient;
use Illuminate\Database\Seeder;

class PatientSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $doctorIds = Doctor::pluck('id')->toArray();

        $patients = [
            [
                'name' => 'Salma Ben Romdhane',
                'age' => 29,
                'email' => 'salma.br@example.com',
                'phone' => '+216 50 112 233',
                'reason' => 'Migraine & Dizziness',
                'appointment_time' => '08:30 AM',
                'status' => 'Confirmed',
                'last_visit' => '15 Oct 2026',
                'notes' => 'Track headache frequency over the next two weeks.',
            ],
            [
                'name' => 'Houssem Ayari',
                'age' => 52,
                'email' => 'houssem.ayari@example.com',
                'phone' => '+216 51 223 344',
                'reason' => 'Post-Surgery Knee Follow-up',
                'appointment_time' => '09:15 AM',
                'status' => 'Confirmed',
                'last_visit' => '02 Nov 2026',
                'notes' => 'Physical therapy progressing well; check mobility.',
            ],
            [
                'name' => 'Mariem Jaziri',
                'age' => 7,
                'email' => 'parent.jaziri@example.com',
                'phone' => '+216 52 334 455',
                'reason' => 'Seasonal Asthma Review',
                'appointment_time' => '10:00 AM',
                'status' => 'Pending',
                'last_visit' => '19 Sep 2026',
                'notes' => 'Renew inhaler prescription and check peak flow.',
            ],
            [
                'name' => 'Rami Chaouch',
                'age' => 38,
                'email' => 'rami.chaouch@example.com',
                'phone' => '+216 53 445 566',
                'reason' => 'Allergic Dermatitis',
                'appointment_time' => '11:00 AM',
                'status' => 'Confirmed',
                'last_visit' => '24 Oct 2026',
                'notes' => 'Evaluate response to topical cream.',
            ],
            [
                'name' => 'Ons Kammoun',
                'age' => 64,
                'email' => 'ons.kammoun@example.com',
                'phone' => '+216 54 556 677',
                'reason' => 'Type 2 Diabetes Checkup',
                'appointment_time' => '11:45 AM',
                'status' => 'Confirmed',
                'last_visit' => '10 Oct 2026',
                'notes' => 'Review fasting blood glucose and HbA1c results.',
            ],
            [
                'name' => 'Bilel Masmoudi',
                'age' => 41,
                'email' => 'bilel.masmoudi@example.com',
                'phone' => '+216 55 667 788',
                'reason' => 'Arrhythmia Monitoring',
                'appointment_time' => '01:30 PM',
                'status' => 'Pending',
                'last_visit' => '28 Oct 2026',
                'notes' => 'Review 24-hour Holter monitor report.',
            ],
            [
                'name' => 'Syrine Hammami',
                'age' => 24,
                'email' => 'syrine.hammami@example.com',
                'phone' => '+216 56 778 899',
                'reason' => 'Annual General Checkup',
                'appointment_time' => '02:00 PM',
                'status' => 'Confirmed',
                'last_visit' => '14 Jan 2026',
                'notes' => 'Routine blood panel and blood pressure check.',
            ],
            [
                'name' => 'Walid Dridi',
                'age' => 49,
                'email' => 'walid.dridi@example.com',
                'phone' => '+216 57 889 900',
                'reason' => 'Lower Back Pain',
                'appointment_time' => '03:00 PM',
                'status' => 'Pending',
                'last_visit' => '05 Nov 2026',
                'notes' => 'Review lumbar MRI scan.',
            ],
            [
                'name' => 'Nour El Houda Sassi',
                'age' => 35,
                'email' => 'nour.sassi@example.com',
                'phone' => '+216 58 990 011',
                'reason' => 'Thyroid Panel Follow-up',
                'appointment_time' => '03:45 PM',
                'status' => 'Confirmed',
                'last_visit' => '18 Oct 2026',
                'notes' => 'Adjust levothyroxine dosage if TSH remains elevated.',
            ],
            [
                'name' => 'Anis Ferchichi',
                'age' => 61,
                'email' => 'anis.ferchichi@example.com',
                'phone' => '+216 59 101 202',
                'reason' => 'Cholesterol & Blood Pressure',
                'appointment_time' => '04:30 PM',
                'status' => 'Pending',
                'last_visit' => '22 Sep 2026',
                'notes' => 'Follow up on lipid profile after diet changes.',
            ],
        ];

        foreach ($patients as $index => $patient) {
            $doctorId = !empty($doctorIds) ? $doctorIds[$index % count($doctorIds)] : null;

            Patient::firstOrCreate(
                ['email' => $patient['email']],
                array_merge($patient, ['doctor_id' => $doctorId])
            );
        }
    }
}