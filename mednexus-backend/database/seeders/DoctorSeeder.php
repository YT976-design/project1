<?php

namespace Database\Seeders;

use App\Models\Doctor;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DoctorSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $doctors = [
            [
                'name' => 'Dr. Karim Mansour',
                'email' => 'karim@mednexus.com',
                'specialty' => 'Neurology',
                'phone' => '+216 21 234 567',
            ],
            [
                'name' => 'Dr. Nadia Chaabane',
                'email' => 'nadia@mednexus.com',
                'specialty' => 'Pediatrics',
                'phone' => '+216 22 345 678',
            ],
            [
                'name' => 'Dr. Mehdi Khelifi',
                'email' => 'mehdi@mednexus.com',
                'specialty' => 'Orthopedics',
                'phone' => '+216 23 456 789',
            ],
            [
                'name' => 'Dr. Ines Bouazizi',
                'email' => 'ines@mednexus.com',
                'specialty' => 'Dermatology',
                'phone' => '+216 24 567 890',
            ],
            [
                'name' => 'Dr. Tarek Jemni',
                'email' => 'tarek@mednexus.com',
                'specialty' => 'General Medicine',
                'phone' => '+216 25 678 901',
            ],
        ];

        foreach ($doctors as $doc) {
            Doctor::firstOrCreate(
                ['email' => $doc['email']],
                [
                    'name' => $doc['name'],
                    'password' => Hash::make('password123'),
                    'specialty' => $doc['specialty'],
                    'phone' => $doc['phone'],
                ]
            );
        }
    }
}