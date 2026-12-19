<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Slot extends Model
{
    public const AVAILABLE = 'available';

    public const BOOKED = 'booked';

    public const BLOCKED = 'blocked';

    protected $fillable = ['doctor_id', 'starts_at', 'ends_at', 'status'];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function appointment(): HasOne
    {
        return $this->hasOne(Appointment::class)->where('status', '!=', Appointment::CANCELLED);
    }

    /** Bookable = available and still in the future. */
    public function scopeBookable(Builder $query): Builder
    {
        return $query->where('status', self::AVAILABLE)->where('starts_at', '>', now());
    }
}
