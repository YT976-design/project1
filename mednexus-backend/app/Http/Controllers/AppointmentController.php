<?php

namespace App\Http\Controllers;

use App\Http\Resources\AppointmentResource;
use App\Services\SlotService;
use Illuminate\Http\Request;

class AppointmentController extends Controller
{
    /** POST /api/appointments — patients book without an account. */
    public function store(Request $request, SlotService $slots)
    {
        $data = $request->validate([
            'slot_id' => ['required', 'integer', 'exists:slots,id'],
            'doctor_id' => ['required', 'integer', 'exists:doctors,id'],
            'patient_name' => ['required', 'string', 'min:2', 'max:120'],
            'patient_phone' => ['required', 'string', 'regex:/^[0-9+()\-\s]{6,20}$/'],
            'patient_email' => ['nullable', 'email', 'max:255'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $appointment = $slots->book($data['slot_id'], $data, (int) $data['doctor_id']);

        return (new AppointmentResource($appointment))->response()->setStatusCode(201);
    }
}
