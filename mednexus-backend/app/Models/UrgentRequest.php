<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class UrgentRequest extends Model
{
    public const PRIORITIES = ['High', 'Medium', 'Low'];

    public const STATUSES = ['pending', 'in_review', 'responded', 'closed'];

    protected $fillable = [
        'public_id', 'patient_name', 'contact_phone', 'message', 'photo_path', 'photo_thumb_path', 'latitude',
        'longitude', 'location_label', 'priority', 'status', 'assigned_hospital_id', 'handled_by', 'responded_at',
    ];

    protected $hidden = ['photo_path', 'photo_thumb_path'];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'responded_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (UrgentRequest $request) {
            $request->public_id ??= (string) Str::uuid();
        });
    }

    public function assignedHospital(): BelongsTo
    {
        return $this->belongsTo(Hospital::class, 'assigned_hospital_id');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }

    public function responses(): HasMany
    {
        return $this->hasMany(UrgentResponse::class)->orderBy('created_at');
    }

    public function latestResponse(): HasOne
    {
        return $this->hasOne(UrgentResponse::class)->latestOfMany();
    }

    public function priorityRank(): int
    {
        return array_search($this->priority, self::PRIORITIES, true) ?: 0;
    }
}
