<?php

namespace Database\Seeders;

use App\Models\Doctor;
use App\Models\Patient;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $doctor = Doctor::create([
            'name' => 'Dr. Sarah Jenkins',
            'email' => 'sarah@mednexus.com',
            'password' => Hash::make('password123'),
            'specialty' => 'Cardiology',
            'phone' => '+216 20 123 456',
        ]);

        Doctor::create([
            'name' => 'Staff Alex Martin',
            'email' => 'staff.alex@mednexus.com',
            'password' => Hash::make('password123'),
            'specialty' => 'Emergency Triage',
            'phone' => '+216 20 654 321',
        ]);

        Patient::create([
            'doctor_id' => $doctor->id,
            'name' => 'Amine Ben Ali',
            'age' => 45,
            'email' => 'amine@example.com',
            'phone' => '+216 55 111 222',
            'reason' => 'Follow-up - Hypertension',
            'appointment_time' => '09:00 AM',
            'status' => 'Confirmed',
            'last_visit' => '12 Oct 2026',
            'notes' => 'Blood pressure stabilizing. Continue current dosage.',
        ]);

        Patient::create([
            'doctor_id' => $doctor->id,
            'name' => 'Leila Trabelsi',
            'age' => 32,
            'email' => 'leila@example.com',
            'phone' => '+216 55 333 444',
            'reason' => 'Routine Cardiac Checkup',
            'appointment_time' => '10:30 AM',
            'status' => 'Pending',
            'last_visit' => '03 Sep 2026',
            'notes' => 'ECG scheduled before consultation.',
        ]);

        Patient::create([
            'doctor_id' => $doctor->id,
            'name' => 'Youssef Gharbi',
            'age' => 58,
            'email' => 'youssef@example.com',
            'phone' => '+216 55 777 888',
            'reason' => 'Chest Pain Evaluation',
            'appointment_time' => '02:15 PM',
            'status' => 'Confirmed',
            'last_visit' => '01 Nov 2026',
            'notes' => 'Review lab results from last week.',
        ]);
    }
}