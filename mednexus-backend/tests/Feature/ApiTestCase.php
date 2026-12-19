<?php

namespace Tests\Feature;

use App\Models\Doctor;
use App\Models\Slot;
use App\Models\User;
use Database\Seeders\DoctorSeeder;
use Database\Seeders\HospitalSeeder;
use Database\Seeders\SpecialtySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

abstract class ApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([HospitalSeeder::class, SpecialtySeeder::class, DoctorSeeder::class]);
    }

    protected function futureSlot(Doctor $doctor, string $when = '+2 days 10:00'): Slot
    {
        $start = now()->modify($when);

        return Slot::create([
            'doctor_id' => $doctor->id,
            'starts_at' => $start,
            'ends_at' => $start->copy()->addMinutes(20),
            'status' => Slot::AVAILABLE,
        ]);
    }

    protected function doctorUser(?Doctor $doctor = null): User
    {
        $doctor ??= Doctor::firstOrFail();
        $user = User::factory()->create(['role' => User::ROLE_DOCTOR, 'hospital_id' => $doctor->hospital_id]);
        $doctor->update(['user_id' => $user->id]);

        return $user;
    }

    protected function staffUser(): User
    {
        return User::factory()->create(['role' => User::ROLE_STAFF, 'hospital_id' => Doctor::firstOrFail()->hospital_id]);
    }
}
