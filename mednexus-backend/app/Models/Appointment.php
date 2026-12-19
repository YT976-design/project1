<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Appointment extends Model
{
    public const PENDING = 'Pending';

    public const CONFIRMED = 'Confirmed';

    public const CANCELLED = 'Cancelled';

    public const COMPLETED = 'Completed';

    public const STATUSES = [self::PENDING, self::CONFIRMED, self::CANCELLED, self::COMPLETED];

    protected $fillable = [
        'reference', 'slot_id', 'doctor_id', 'patient_id', 'patient_name', 'patient_email', 'patient_phone',
        'reason', 'type', 'status', 'starts_at', 'notes', 'reminder_sent_at',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'reminder_sent_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Appointment $appointment) {
            $appointment->reference ??= 'MNX-'.Str::upper(Str::random(8));
        });
    }

    public function slot(): BelongsTo
    {
        return $this->belongsTo(Slot::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
