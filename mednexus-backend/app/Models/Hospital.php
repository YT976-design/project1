<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Hospital extends Model
{
    protected $fillable = [
        'name',
        'address',
        'phone',
        'status',
        'distance',
        'eta',
        'services',
    ];

    protected function casts(): array
    {
        return [
            'services' => 'array',
        ];
    }
}