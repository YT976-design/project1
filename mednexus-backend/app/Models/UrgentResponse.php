<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UrgentResponse extends Model
{
    protected $fillable = ['urgent_request_id', 'user_id', 'hospital_id', 'message', 'eta_minutes'];

    public function urgentRequest(): BelongsTo
    {
        return $this->belongsTo(UrgentRequest::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function hospital(): BelongsTo
    {
        return $this->belongsTo(Hospital::class);
    }
}
