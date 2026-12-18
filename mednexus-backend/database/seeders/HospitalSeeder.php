<?php

namespace Database\Seeders;

use App\Models\Hospital;
use Illuminate\Database\Seeder;

class HospitalSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $hospitals = [
            [
                'name' => 'Hôpital Charles Nicolle',
                'address' => 'Boulevard du 9 Avril 1938, Tunis',
                'phone' => '+216 71 578 000',
                'status' => 'Available',
                'distance' => '2.1 km',
                'eta' => '7 min',
                'services' => ['Emergency', 'Ambulance', 'IRM', 'Cardiology'],
            ],
            [
                'name' => 'Clinique Pasteur',
                'address' => 'Centre Urbain Nord, Tunis',
                'phone' => '+216 71 948 100',
                'status' => 'Available',
                'distance' => '4.5 km',
                'eta' => '12 min',
                'services' => ['Ambulance', 'Surgery', 'Scanner', 'ICU'],
            ],
            [
                'name' => 'Hôpital La Rabta',
                'address' => 'Rue Jebel Lakhdar, Tunis',
                'phone' => '+216 71 578 777',
                'status' => 'Limited',
                'distance' => '3.4 km',
                'eta' => '10 min',
                'services' => ['Emergency', 'Neurology', 'Cardiology'],
            ],
            [
                'name' => 'Clinique Les Oliviers',
                'address' => 'Route de Tunis Km 1.5, Sousse',
                'phone' => '+216 73 242 711',
                'status' => 'Available',
                'distance' => '5.8 km',
                'eta' => '15 min',
                'services' => ['Ambulance', 'IRM', 'Pediatrics', 'Orthopedics'],
            ],
            [
                'name' => 'Hôpital Habib Bourguiba',
                'address' => 'Route El Ain Km 0.5, Sfax',
                'phone' => '+216 74 241 511',
                'status' => 'Limited',
                'distance' => '6.2 km',
                'eta' => '18 min',
                'services' => ['Emergency', 'Ambulance', 'Trauma Center'],
            ],
        ];

        foreach ($hospitals as $hospital) {
            Hospital::firstOrCreate(
                ['name' => $hospital['name']],
                $hospital
            );
        }
    }
}