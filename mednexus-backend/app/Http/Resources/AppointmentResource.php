<?php

namespace App\Http\Resources;

use App\Models\Appointment;
use App\Models\Patient;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Appointment */
class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'status' => $this->status,
            'type' => $this->type,
            'reason' => $this->reason,
            'starts_at' => $this->starts_at->format('Y-m-d\TH:i:s'),
            'date' => $this->starts_at->format('Y-m-d'),
            'time' => $this->starts_at->format('H:i'),
            'patient_id' => $this->patient_id,
            'patient_name' => $this->patient_name,
            'patient_initials' => Patient::initialsFor($this->patient_name),
            'patient_email' => $this->patient_email,
            'patient_phone' => $this->patient_phone,
            'notes' => $this->notes,
            'doctor' => $this->whenLoaded('doctor', fn () => [
                'id' => $this->doctor->id,
                'name' => $this->doctor->name,
                'title' => $this->doctor->title,
                'hospital' => $this->doctor->relationLoaded('hospital') ? [
                    'id' => $this->doctor->hospital->id,
                    'name' => $this->doctor->hospital->name,
                    'address' => $this->doctor->hospital->address,
                ] : null,
            ]),
            'patient' => $this->whenLoaded('patient', fn () => $this->patient ? [
                'id' => $this->patient->id,
                'age' => $this->patient->age,
                'gender' => $this->patient->gender,
            ] : null),
        ];
    }
}
