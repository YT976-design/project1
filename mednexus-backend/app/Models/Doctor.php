<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Doctor extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'hospital_id', 'specialty_id', 'name', 'title', 'email', 'phone', 'photo_url', 'room',
        'floor', 'wing', 'bio', 'quote', 'education', 'experience_years', 'languages', 'rating',
        'reviews_count', 'patients_count', 'verified',
    ];

    protected function casts(): array
    {
        return [
            'languages' => 'array',
            'rating' => 'float',
            'verified' => 'boolean',
            'experience_years' => 'integer',
            'reviews_count' => 'integer',
            'patients_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function hospital(): BelongsTo
    {
        return $this->belongsTo(Hospital::class);
    }

    public function specialty(): BelongsTo
    {
        return $this->belongsTo(Specialty::class);
    }

    public function slots(): HasMany
    {
        return $this->hasMany(Slot::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(DoctorReview::class);
    }
}
