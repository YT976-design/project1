<?php

namespace App\Http\Resources;

use App\Models\UrgentRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin UrgentRequest */
class UrgentRequestResource extends JsonResource
{
    private bool $staffView = false;

    /** Include contact details and photo links (staff only). */
    public function forStaff(): static
    {
        $this->staffView = true;

        return $this;
    }

    public function toArray(Request $request): array
    {
        $data = [
            'id' => $this->public_id,
            'message' => $this->message,
            'priority' => $this->priority,
            'status' => $this->status,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'location_label' => $this->location_label,
            'created_at' => $this->created_at?->toIso8601String(),
            'responded_at' => $this->responded_at?->toIso8601String(),
            'has_photo' => (bool) $this->photo_path,
            'assigned_hospital' => $this->whenLoaded('assignedHospital', fn () => $this->assignedHospital
                ? new HospitalResource($this->assignedHospital) : null),
            'responses' => $this->whenLoaded('responses', fn () => $this->responses->map(fn ($r) => [
                'id' => $r->id,
                'message' => $r->message,
                'eta_minutes' => $r->eta_minutes,
                'author' => $r->relationLoaded('author') && $r->author ? $r->author->name : 'Medical Support Team',
                'hospital' => $r->relationLoaded('hospital') && $r->hospital ? $r->hospital->name : null,
                'created_at' => $r->created_at?->toIso8601String(),
            ])),
        ];

        if ($this->staffView) {
            $data += [
                'key' => $this->id,
                'patient_name' => $this->patient_name,
                'contact_phone' => $this->contact_phone,
                'distance_km' => $this->when(isset($this->distance_km), fn () => $this->distance_km),
                'photo_url' => $this->photo_path ? url("/api/staff/urgent-requests/{$this->id}/photo") : null,
                'photo_thumb_url' => $this->photo_path ? url("/api/staff/urgent-requests/{$this->id}/photo?thumb=1") : null,
                'latest_response' => $this->whenLoaded('latestResponse', fn () => $this->latestResponse?->message),
            ];
        }

        return $data;
    }
}
