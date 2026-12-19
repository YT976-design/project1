<?php

namespace App\Http\Controllers\Doctor;

use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Http\Resources\SlotResource;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Services\SlotService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DashboardController extends Controller
{
    private function doctor(Request $request): Doctor
    {
        $doctor = $request->user()->doctor;
        abort_unless($doctor, 403, 'No doctor profile is linked to this account.');

        return $doctor;
    }

    /** GET /api/doctor/appointments?date=Y-m-d — "Patients for Today". */
    public function appointments(Request $request)
    {
        $request->validate(['date' => ['nullable', 'date_format:Y-m-d']]);
        $day = CarbonImmutable::parse($request->input('date', now()->toDateString()));

        $appointments = $this->doctor($request)->appointments()
            ->with('patient')
            ->where('status', '!=', Appointment::CANCELLED)
            ->whereBetween('starts_at', [$day->startOfDay(), $day->endOfDay()])
            ->orderBy('starts_at')
            ->get();

        return AppointmentResource::collection($appointments)->additional(['meta' => ['date' => $day->toDateString()]]);
    }

    /** PATCH /api/doctor/appointments/{appointment} — confirm / complete / cancel, add notes. */
    public function updateAppointment(Request $request, Appointment $appointment, SlotService $slots)
    {
        abort_unless($appointment->doctor_id === $this->doctor($request)->id, 404);

        $data = $request->validate([
            'status' => ['sometimes', Rule::in(Appointment::STATUSES)],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        if (($data['status'] ?? null) === Appointment::CANCELLED) {
            $slots->cancel($appointment);
            unset($data['status']);
        }
        $appointment->update($data);

        return new AppointmentResource($appointment->fresh('patient'));
    }

    /** GET /api/doctor/patients — patients this doctor has seen or will see. */
    public function patients(Request $request)
    {
        $doctor = $this->doctor($request);

        $patients = Patient::query()
            ->whereHas('appointments', fn ($q) => $q->where('doctor_id', $doctor->id))
            ->orderBy('name')
            ->get(['id', 'name', 'date_of_birth', 'gender']);

        return response()->json(['data' => $patients]);
    }

    /** GET /api/doctor/patients/{patient}/history — medical records + visit history. */
    public function history(Request $request, Patient $patient)
    {
        $doctor = $this->doctor($request);
        // Only patients with a relationship to this doctor are visible.
        abort_unless($patient->appointments()->where('doctor_id', $doctor->id)->exists(), 404);

        $records = $patient->medicalRecords()->with('doctor:id,name')->orderByDesc('recorded_on')->get();
        $visits = $patient->appointments()->with('doctor:id,name')->orderByDesc('starts_at')->limit(20)->get();

        return response()->json(['data' => [
            'patient' => $patient->only(['id', 'name', 'email', 'phone', 'age', 'initials', 'gender', 'blood_type', 'allergies', 'notes']),
            'records' => $records->map(fn ($r) => [
                'id' => $r->id,
                'date' => $r->recorded_on->toDateString(),
                'diagnosis' => $r->diagnosis,
                'details' => $r->details,
                'prescription' => $r->prescription,
                'doctor' => $r->doctor?->name,
            ]),
            'visits' => AppointmentResource::collection($visits)->resolve(),
        ]]);
    }

    /** POST /api/doctor/patients/{patient}/records — add a note/diagnosis to the history. */
    public function addRecord(Request $request, Patient $patient)
    {
        $doctor = $this->doctor($request);
        abort_unless($patient->appointments()->where('doctor_id', $doctor->id)->exists(), 404);

        $data = $request->validate([
            'diagnosis' => ['required', 'string', 'max:255'],
            'details' => ['nullable', 'string', 'max:4000'],
            'prescription' => ['nullable', 'string', 'max:2000'],
        ]);

        $record = $patient->medicalRecords()->create($data + ['doctor_id' => $doctor->id, 'recorded_on' => now()->toDateString()]);

        return response()->json(['data' => $record], 201);
    }

    /** GET /api/doctor/slots?date= — own bookable slots (for follow-up scheduling). */
    public function slots(Request $request)
    {
        $request->validate(['date' => ['required', 'date_format:Y-m-d']]);
        $day = CarbonImmutable::parse($request->input('date'));

        return SlotResource::collection(
            $this->doctor($request)->slots()->bookable()
                ->whereBetween('starts_at', [$day->startOfDay(), $day->endOfDay()])
                ->orderBy('starts_at')->get()
        );
    }

    /** POST /api/doctor/follow-ups — book a confirmed follow-up for an existing patient. */
    public function followUp(Request $request, SlotService $slots)
    {
        $doctor = $this->doctor($request);
        $data = $request->validate([
            'patient_id' => ['required', 'integer', 'exists:patients,id'],
            'slot_id' => ['required', 'integer', 'exists:slots,id'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $patient = Patient::findOrFail($data['patient_id']);
        abort_unless($patient->appointments()->where('doctor_id', $doctor->id)->exists(), 422, 'This patient is not in your care.');

        $appointment = $slots->book($data['slot_id'], [
            'patient_id' => $patient->id,
            'patient_name' => $patient->name,
            'patient_email' => $patient->email,
            'patient_phone' => $patient->phone,
            'reason' => $data['reason'] ?: 'Follow-up',
            'type' => 'follow-up',
            'status' => Appointment::CONFIRMED,
        ], $doctor->id);

        return (new AppointmentResource($appointment))->response()->setStatusCode(201);
    }
}
