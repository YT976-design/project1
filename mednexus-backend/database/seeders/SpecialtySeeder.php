<?php

namespace Database\Seeders;

use App\Models\Specialty;
use Illuminate\Database\Seeder;

class SpecialtySeeder extends Seeder
{
    public function run(): void
    {
        $specialties = [
            // slug, name, practitioner, tagline, icon, featured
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
        ];

        foreach ($specialties as $i => [$slug, $name, $practitioner, $tagline, $icon, $featured]) {
            Specialty::updateOrCreate(['slug' => $slug], compact('name', 'practitioner', 'tagline', 'icon', 'featured') + ['sort_order' => $i]);
        }
    }
}
