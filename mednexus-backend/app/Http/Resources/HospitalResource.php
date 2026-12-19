<?php

namespace App\Http\Resources;

use App\Models\Hospital;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Hospital */
class HospitalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'address' => $this->address,
            'district' => $this->district,
            'city' => $this->city,
            'phone' => $this->phone,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'status' => $this->status,
            'emergency_beds_total' => $this->emergency_beds_total,
            'emergency_beds_available' => $this->emergency_beds_available,
            'services' => collect(config('mednexus.services'))
                ->map(fn ($label, $key) => ['key' => $key, 'label' => $label, 'status' => $this->serviceStatus($key)])
                ->values(),
            'distance_km' => $this->when($this->distance_km !== null, fn () => $this->distance_km),
            'eta_minutes' => $this->when($this->eta_minutes !== null, fn () => $this->eta_minutes),
        ];
    }
}
