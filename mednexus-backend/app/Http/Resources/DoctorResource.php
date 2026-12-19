<?php

namespace App\Http\Resources;

use App\Models\Doctor;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Doctor */
class DoctorResource extends JsonResource
{
    private function hasComputed(string $key): bool
    {
        return array_key_exists($key, $this->resource->getAttributes());
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'title' => $this->title,
            'photo_url' => $this->photo_url,
            'room' => $this->room,
            'floor' => $this->floor,
            'wing' => $this->wing,
            'bio' => $this->bio,
            'quote' => $this->quote,
            'education' => $this->education,
            'experience_years' => $this->experience_years,
            'languages' => $this->languages ?? [],
            'rating' => $this->rating,
            'reviews_count' => $this->reviews_count,
            'patients_count' => $this->patients_count,
            'verified' => $this->verified,
            'specialty' => new SpecialtyResource($this->whenLoaded('specialty')),
            'hospital' => new HospitalResource($this->whenLoaded('hospital')),
            'reviews' => $this->whenLoaded('reviews', fn () => $this->reviews->map(fn ($r) => [
                'id' => $r->id,
                'author_name' => $r->author_name,
                'rating' => $r->rating,
                'comment' => $r->comment,
                'created_at' => $r->created_at?->toIso8601String(),
            ])),
            // Present on list endpoints filtered by date.
            'available_count' => $this->when($this->hasComputed('available_count'), fn () => (int) $this->available_count),
            'first_available' => $this->when($this->hasComputed('available_count'), fn () => $this->first_available),
            'next_slots' => $this->when($this->hasComputed('available_count'), fn () => $this->next_slots ?? []),
        ];
    }
}
