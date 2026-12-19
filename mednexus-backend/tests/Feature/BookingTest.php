<?php

namespace Tests\Feature;

use App\Events\AppointmentBooked;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Slot;
use App\Services\SlotService;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Event;

class BookingTest extends ApiTestCase
{
    private function payload(Slot $slot, array $extra = []): array
    {
        return $extra + [
            'slot_id' => $slot->id, 'doctor_id' => $slot->doctor_id,
            'patient_name' => 'Jane Patient', 'patient_phone' => '+216 55 123 456', 'reason' => 'Check-up',
        ];
    }

    public function test_patient_can_book_an_available_slot(): void
    {
        Event::fake([AppointmentBooked::class]);
        $slot = $this->futureSlot(Doctor::firstOrFail());

        $this->postJson('/api/appointments', $this->payload($slot))
            ->assertCreated()
            ->assertJsonPath('data.status', 'Pending')
            ->assertJsonPath('data.patient_name', 'Jane Patient');

        $this->assertSame(Slot::BOOKED, $slot->fresh()->status);
        Event::assertDispatched(AppointmentBooked::class);
    }

    public function test_same_slot_cannot_be_booked_twice(): void
    {
        $slot = $this->futureSlot(Doctor::firstOrFail());

        $this->postJson('/api/appointments', $this->payload($slot))->assertCreated();
        $this->postJson('/api/appointments', $this->payload($slot, ['patient_name' => 'Someone Else']))
            ->assertStatus(409)
            ->assertJsonPath('code', 'slot_unavailable');

        $this->assertSame(1, Appointment::where('slot_id', $slot->id)->count());
    }

    public function test_database_rejects_a_second_active_appointment_on_a_slot(): void
    {
        $slot = $this->futureSlot(Doctor::firstOrFail());
        $base = ['slot_id' => $slot->id, 'doctor_id' => $slot->doctor_id, 'patient_name' => 'A', 'starts_at' => $slot->starts_at, 'status' => 'Pending'];
        Appointment::create($base);

        $this->expectException(QueryException::class);
        Appointment::create($base + ['patient_name' => 'B']);
    }

    public function test_slot_must_belong_to_the_doctor_and_be_in_the_future(): void
    {
        [$a, $b] = Doctor::take(2)->get();
        $slot = $this->futureSlot($a);
        $this->postJson('/api/appointments', $this->payload($slot, ['doctor_id' => $b->id]))->assertStatus(409);

        $past = $this->futureSlot($a, '-1 day 10:00');
        $this->postJson('/api/appointments', $this->payload($past))->assertStatus(409);
    }

    public function test_booking_validation(): void
    {
        $this->postJson('/api/appointments', [])->assertStatus(422)
            ->assertJsonValidationErrors(['slot_id', 'doctor_id', 'patient_name', 'patient_phone']);
    }

    public function test_cancelled_slot_becomes_bookable_again_and_cache_is_refreshed(): void
    {
        $doctor = Doctor::firstOrFail();
        $slot = $this->futureSlot($doctor);
        $date = $slot->starts_at->toDateString();

        $this->getJson("/api/doctors/{$doctor->id}/slots?date={$date}")->assertJsonPath('data.0.available', true);
        $this->postJson('/api/appointments', $this->payload($slot))->assertCreated();
        // Cache version bumped by the booking: the list now shows the slot as taken.
        $this->getJson("/api/doctors/{$doctor->id}/slots?date={$date}")->assertJsonPath('data.0.available', false);

        app(SlotService::class)->cancel(Appointment::firstOrFail());
        $this->postJson('/api/appointments', $this->payload($slot, ['patient_name' => 'Second Patient']))->assertCreated();
    }

    public function test_doctor_list_reports_availability_for_the_selected_date(): void
    {
        $doctor = Doctor::whereHas('specialty', fn ($q) => $q->where('slug', 'cardiology'))->firstOrFail();
        $slot = $this->futureSlot($doctor, '+3 days 09:00');
        $this->futureSlot($doctor, '+3 days 14:00');

        $date = $slot->starts_at->toDateString();
        $res = $this->getJson("/api/doctors?specialty=cardiology&date={$date}&time=morning")->assertOk();
        $row = collect($res->json('data'))->firstWhere('id', $doctor->id);

        $this->assertSame(1, $row['available_count']);
        $this->assertSame('09:00', $row['first_available']);
        $this->assertTrue(collect($res->json('data'))->every(fn ($d) => $d['specialty']['slug'] === 'cardiology'));
    }

    public function test_doctor_can_schedule_a_follow_up_for_own_patient(): void
    {
        $doctor = Doctor::firstOrFail();
        $user = $this->doctorUser($doctor);
        $this->postJson('/api/appointments', $this->payload($this->futureSlot($doctor), ['patient_email' => 'jane@test.dev']))->assertCreated();
        $patientId = Appointment::firstOrFail()->patient_id;

        $this->actingAs($user)->postJson('/api/doctor/follow-ups', [
            'patient_id' => $patientId, 'slot_id' => $this->futureSlot($doctor, '+9 days 11:00')->id, 'reason' => 'Review results',
        ])->assertCreated()->assertJsonPath('data.status', 'Confirmed')->assertJsonPath('data.type', 'follow-up');

        $this->actingAs($user)->getJson("/api/doctor/patients/{$patientId}/history")
            ->assertOk()->assertJsonCount(2, 'data.visits');
    }
}
