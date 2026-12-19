<?php

namespace Database\Seeders;

use App\Models\Hospital;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Fictional hospitals (illustrative data) placed around Greater Tunis. */
class HospitalSeeder extends Seeder
{
    public function run(): void
    {
        $all = ['ambulance' => 'Available', 'irm' => 'Available', 'scanner' => 'Available', 'laboratory' => 'Available', 'emergency_beds' => 'Available'];

        $hospitals = [
            ['Riverside Medical Center', '24 Willow Street', 'Riverside', 36.8190, 10.1660, 'Available', 24, 9, $all],
            ['Central Hospital', '8 Avenue Centrale', 'City Centre', 36.7990, 10.1800, 'Available', 30, 12, ['irm' => 'Limited'] + $all],
            ['City General Hospital', '112 North Avenue', 'Oak Quarter', 36.8380, 10.2000, 'Limited', 18, 2, ['emergency_beds' => 'Limited', 'irm' => 'Unavailable'] + $all],
            ['Lakeside Clinic', '3 Lakeshore Drive', 'Lakeside', 36.8320, 10.2330, 'Available', 10, 6, ['irm' => 'Unavailable', 'scanner' => 'Limited'] + $all],
            ['Northgate Children\'s Hospital', '45 Park Lane', 'Northgate', 36.8520, 10.1950, 'Available', 16, 7, ['scanner' => 'Limited'] + $all],
            ['Harbor Heart Institute', '9 Harbor Road', 'Harbor', 36.8150, 10.2700, 'Limited', 12, 1, ['emergency_beds' => 'Limited', 'laboratory' => 'Limited'] + $all],
            ['Westfield Orthopedic & Trauma Center', '77 Elm Gardens', 'Westfield', 36.7850, 10.1300, 'Available', 20, 8, $all],
            ['Bayview Polyclinic', '15 Coast Boulevard', 'Bayview', 36.8650, 10.3200, 'Full', 8, 0, ['emergency_beds' => 'Unavailable', 'ambulance' => 'Limited', 'irm' => 'Unavailable'] + $all],
        ];

        foreach ($hospitals as [$name, $address, $district, $lat, $lng, $status, $beds, $free, $services]) {
            Hospital::updateOrCreate(['slug' => Str::slug($name)], [
                'name' => $name,
                'address' => $address.', '.$district,
                'district' => $district,
                'city' => 'Tunis',
                'phone' => '+216 71 '.random_int(100, 999).' '.random_int(100, 999),
                'latitude' => $lat,
                'longitude' => $lng,
                'status' => $status,
                'emergency_beds_total' => $beds,
                'emergency_beds_available' => $free,
                'services' => $services,
            ]);
        }
    }
}
