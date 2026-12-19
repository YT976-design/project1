<?php

namespace App\Http\Resources;

use App\Models\Slot;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Slot */
class SlotResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'doctor_id' => $this->doctor_id,
            'starts_at' => $this->starts_at->format('Y-m-d\TH:i:s'),
            'ends_at' => $this->ends_at->format('Y-m-d\TH:i:s'),
            'time' => $this->starts_at->format('H:i'),
            'end_time' => $this->ends_at->format('H:i'),
            'status' => $this->status,
            'available' => $this->status === 'available' && $this->starts_at->isFuture(),
        ];
    }
}
