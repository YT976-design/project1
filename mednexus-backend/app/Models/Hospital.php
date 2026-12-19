<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Hospital extends Model
{
    use HasFactory;

    public const STATUSES = ['Available', 'Limited', 'Full'];

    public const SERVICE_STATUSES = ['Available', 'Limited', 'Unavailable'];

    protected $fillable = [
        'name', 'slug', 'address', 'district', 'city', 'phone', 'latitude', 'longitude', 'status',
        'emergency_beds_total', 'emergency_beds_available', 'services',
    ];

    // The PostGIS geography column is internal; never serialize it.
    protected $hidden = ['location'];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'services' => 'array',
            'emergency_beds_total' => 'integer',
            'emergency_beds_available' => 'integer',
        ];
    }

    public function doctors(): HasMany
    {
        return $this->hasMany(Doctor::class);
    }

    public function serviceStatus(string $key): string
    {
        return $this->services[$key] ?? 'Unavailable';
    }
}
