<?php

namespace Database\Seeders;

use App\Models\Doctor;
use App\Models\DoctorReview;
use App\Models\Hospital;
use App\Models\Specialty;
use Illuminate\Database\Seeder;

/** Illustrative doctors. Names and profiles are fictional. */
class DoctorSeeder extends Seeder
{
    public function run(): void
    {
        $h = Hospital::pluck('id', 'slug');
        $s = Specialty::pluck('id', 'slug');

        // name, specialty, hospital slug, title, room, floor, wing, years, languages, rating, reviews, patients, education
        $doctors = [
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
            ['Dr. Nadia Chaabane', 'pediatrics', 'northgate-childrens-hospital', 'Consultant pediatrician', '101', '1', 'Children\'s wing', 14, ['Arabic', 'French', 'English'], 4.9, 356, 11000, 'Faculty of Medicine of Tunis'],
            ['Dr. Thomas Grant', 'pediatrics', 'northgate-childrens-hospital', 'Pediatrician', '106', '1', 'Children\'s wing', 9, ['English', 'French'], 4.7, 122, 5600, 'King\'s College London'],
            ['Dr. Mehdi Khelifi', 'orthopedics', 'westfield-orthopedic-trauma-center', 'Orthopedic surgeon', '220', '2', 'Trauma wing', 17, ['Arabic', 'French'], 4.6, 201, 9000, 'Faculty of Medicine of Sfax'],
            ['Dr. Claire Dubois', 'orthopedics', 'westfield-orthopedic-trauma-center', 'Sports medicine orthopedist', '224', '2', 'Trauma wing', 11, ['French', 'English'], 4.8, 154, 6200, 'Université de Bordeaux'],
            ['Dr. Ines Bouazizi', 'dermatology', 'lakeside-clinic', 'Dermatologist', '030', 'G', 'Skin clinic', 8, ['Arabic', 'French'], 4.7, 189, 6800, 'Faculty of Medicine of Tunis'],
            ['Dr. Omar Farouk', 'dermatology', 'central-hospital', 'Consultant dermatologist', '140', '1', 'Skin clinic', 19, ['Arabic', 'English'], 4.5, 230, 10400, 'Cairo University'],
            ['Dr. Amel Gharsalli', 'ophthalmology', 'city-general-hospital', 'Ophthalmologist', '250', '2', 'Eye clinic', 13, ['Arabic', 'French'], 4.6, 140, 7000, 'Faculty of Medicine of Tunis'],
            ['Dr. Sophie Martin', 'gynecology', 'riverside-medical-center', 'Obstetrician-gynecologist', '150', '1', 'Women\'s health', 12, ['French', 'English'], 4.8, 205, 8200, 'Université de Montpellier'],
            ['Dr. Walid Hamdi', 'pulmonology', 'central-hospital', 'Pulmonologist', '330', '3', 'Respiratory unit', 15, ['Arabic', 'French'], 4.6, 118, 6900, 'Faculty of Medicine of Sousse'],
            ['Dr. Rania Saidi', 'endocrinology', 'riverside-medical-center', 'Endocrinologist', '160', '1', 'Diabetes centre', 10, ['Arabic', 'French', 'English'], 4.7, 99, 4300, 'Faculty of Medicine of Tunis'],
            ['Dr. David Cohen', 'psychiatry', 'lakeside-clinic', 'Psychiatrist', '040', 'G', 'Wellbeing centre', 20, ['English', 'French'], 4.6, 87, 3900, 'McGill University'],
        ];

        $quotes = [
            'Dedicated to providing the best care with a patient-centered approach.',
            'Listening first is the most important part of good medicine.',
            'Prevention and clear explanations make every treatment better.',
        ];
        $comments = [
            'Very attentive and took the time to explain everything.',
            'Punctual, kind and professional. Highly recommended.',
            'Clear explanations and a thorough examination.',
            'The appointment ran on time and I felt listened to.',
        ];
        $authors = ['Amira B.', 'John D.', 'Salma K.', 'Rami T.', 'Emma L.', 'Hichem M.'];

        foreach ($doctors as $i => [$name, $spec, $hosp, $title, $room, $floor, $wing, $years, $langs, $rating, $reviews, $patients, $edu]) {
            $specialty = Specialty::find($s[$spec]);
            $doctor = Doctor::updateOrCreate(['name' => $name], [
                'specialty_id' => $s[$spec],
                'hospital_id' => $h[$hosp],
                'title' => $title,
                'email' => strtolower(str_replace([' ', '.'], ['.', ''], substr($name, 4))).'@mednexus.test',
                'room' => $room,
                'floor' => $floor,
                'wing' => $wing,
                'experience_years' => $years,
                'languages' => $langs,
                'rating' => $rating,
                'reviews_count' => $reviews,
                'patients_count' => $patients,
                'education' => $edu,
                'verified' => true,
                'quote' => $quotes[$i % count($quotes)],
                'bio' => sprintf(
                    'Specialized in %s with a focus on %s. %s years of clinical experience and a patient-centered, evidence-based approach.',
                    strtolower($specialty->name),
                    match ($spec) {
                        'cardiology' => 'preventive care and advanced cardiac treatments',
                        'general' => 'chronic disease follow-up and family health',
                        'neurology' => 'headaches, epilepsy and stroke prevention',
                        'dentistry' => 'preventive dentistry and minimally invasive care',
                        'pediatrics' => 'child development, vaccination and acute care',
                        'orthopedics' => 'sports injuries and joint preservation',
                        'dermatology' => 'skin cancer screening and chronic skin conditions',
                        default => 'comprehensive, coordinated care',
                    },
                    $years,
                ),
            ]);

            if ($doctor->reviews()->doesntExist()) {
                foreach (range(0, 2) as $k) {
                    DoctorReview::create([
                        'doctor_id' => $doctor->id,
                        'author_name' => $authors[($i + $k) % count($authors)],
                        'rating' => $k === 2 ? 4 : 5,
                        'comment' => $comments[($i + $k) % count($comments)],
                        'created_at' => now()->subDays(($i + 1) * ($k + 2)),
                    ]);
                }
            }
        }
    }
}
