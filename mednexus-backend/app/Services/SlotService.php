<?php

namespace App\Services;

use App\Events\AppointmentBooked;
use App\Exceptions\SlotUnavailableException;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Slot;
use App\Notifications\AppointmentConfirmation;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class SlotService
{
    private const VERSION_KEY = 'mednexus:slots:version';

    /** Cache version used in every doctor/slot cache key; bumped whenever availability changes. */
    public function cacheVersion(): int
    {
        return (int) Cache::rememberForever(self::VERSION_KEY, fn () => 1);
    }

    public function invalidateCache(): void
    {
        Cache::forever(self::VERSION_KEY, $this->cacheVersion() + 1);
    }

    public function remember(string $key, callable $callback): mixed
    {
        return Cache::remember(
            "mednexus:v{$this->cacheVersion()}:{$key}",
            (int) config('mednexus.cache_ttl', 300),
            $callback,
        );
    }

    /**
     * Create the 20-minute slots for a doctor across the next N days (idempotent).
     */
    public function generateForDoctor(Doctor $doctor, CarbonInterface $from, int $days): int
    {
        $minutes = (int) config('mednexus.slot_minutes', 20);
        $hours = config('mednexus.working_hours');
        $rows = [];
        $now = now();
        $day = CarbonImmutable::parse($from)->startOfDay();

        for ($i = 0; $i < $days; $i++, $day = $day->addDay()) {
            foreach ($hours[$day->dayOfWeekIso] ?? [] as [$start, $end]) {
                $cursor = $day->setTimeFromTimeString($start);
                $stop = $day->setTimeFromTimeString($end);
                while ($cursor->addMinutes($minutes) <= $stop) {
                    $rows[] = [
                        'doctor_id' => $doctor->id,
                        'starts_at' => $cursor->format('Y-m-d H:i:s'),
                        'ends_at' => $cursor->addMinutes($minutes)->format('Y-m-d H:i:s'),
                        'status' => Slot::AVAILABLE,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                    $cursor = $cursor->addMinutes($minutes);
                }
            }
        }

        $created = 0;
        foreach (array_chunk($rows, 500) as $chunk) {
            $created += Slot::insertOrIgnore($chunk);
        }
        if ($created > 0) {
            $this->invalidateCache();
        }

        return $created;
    }

    /**
     * Book a slot. Double booking is prevented twice over:
     *  1. a row lock (SELECT ... FOR UPDATE) + status check inside a transaction;
     *  2. a partial unique index on appointments(slot_id) for non-cancelled rows.
     *
     * @param  array{patient_name:string, patient_email?:?string, patient_phone?:?string, reason?:?string, type?:string, status?:string, patient_id?:?int}  $data
     *
     * @throws SlotUnavailableException
     */
    public function book(int $slotId, array $data, ?int $expectedDoctorId = null): Appointment
    {
        try {
            $appointment = DB::transaction(function () use ($slotId, $data, $expectedDoctorId) {
                /** @var Slot|null $slot */
                $slot = Slot::query()->whereKey($slotId)->lockForUpdate()->first();

                if (! $slot || ($expectedDoctorId !== null && $slot->doctor_id !== $expectedDoctorId)) {
                    throw new SlotUnavailableException('This time slot does not exist.');
                }
                if ($slot->status !== Slot::AVAILABLE || $slot->starts_at->isPast()) {
                    throw new SlotUnavailableException('This time slot has just been booked. Please choose another one.');
                }

                $patientId = $data['patient_id'] ?? $this->resolvePatient($data)?->id;

                $slot->update(['status' => Slot::BOOKED]);

                return Appointment::create([
                    'slot_id' => $slot->id,
                    'doctor_id' => $slot->doctor_id,
                    'patient_id' => $patientId,
                    'patient_name' => $data['patient_name'],
                    'patient_email' => $data['patient_email'] ?? null,
                    'patient_phone' => $data['patient_phone'] ?? null,
                    'reason' => $data['reason'] ?? null,
                    'type' => $data['type'] ?? 'consultation',
                    'status' => $data['status'] ?? Appointment::PENDING,
                    'starts_at' => $slot->starts_at,
                ]);
            });
        } catch (QueryException $e) {
            // Unique-index violation: a concurrent transaction won the race.
            if (in_array($e->getCode(), ['23505', '23000', '19'], true) || str_contains($e->getMessage(), 'UNIQUE')) {
                throw new SlotUnavailableException('This time slot has just been booked. Please choose another one.');
            }
            throw $e;
        }

        $this->invalidateCache();
        $appointment->load('doctor.hospital', 'doctor.specialty');

        if ($appointment->patient_email) {
            Notification::route('mail', $appointment->patient_email)
                ->notify(new AppointmentConfirmation($appointment));
        }
        AppointmentBooked::dispatch($appointment);

        return $appointment;
    }

    public function cancel(Appointment $appointment): Appointment
    {
        DB::transaction(function () use ($appointment) {
            $appointment->update(['status' => Appointment::CANCELLED]);
            Slot::whereKey($appointment->slot_id)->where('starts_at', '>', now())->update(['status' => Slot::AVAILABLE]);
        });
        $this->invalidateCache();

        return $appointment;
    }

    private function resolvePatient(array $data): ?Patient
    {
        $email = $data['patient_email'] ?? null;
        $phone = $data['patient_phone'] ?? null;
        if (! $email && ! $phone) {
            return Patient::create(['name' => $data['patient_name']]);
        }

        $patient = Patient::query()
            ->when($email, fn ($q) => $q->where('email', $email), fn ($q) => $q->where('phone', $phone))
            ->first();

        return $patient ?? Patient::create([
            'name' => $data['patient_name'],
            'email' => $email,
            'phone' => $phone,
        ]);
    }
}
