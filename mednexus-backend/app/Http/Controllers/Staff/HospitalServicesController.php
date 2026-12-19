<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Http\Resources\HospitalResource;
use App\Models\Hospital;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HospitalServicesController extends Controller
{
    /** GET /api/staff/hospital — the staff member's own hospital and its service status. */
    public function show(Request $request)
    {
        $hospital = $request->user()->hospital ?? Hospital::orderBy('id')->firstOrFail();

        return new HospitalResource($hospital);
    }

    /** PATCH /api/staff/hospital/services — update availability of the staff member's hospital. */
    public function update(Request $request)
    {
        $hospital = $request->user()->hospital;
        abort_unless($hospital, 403, 'No hospital is linked to this account.');

        $keys = array_keys(config('mednexus.services'));
        $data = $request->validate([
            'services' => ['sometimes', 'array'],
            'services.*' => [Rule::in(Hospital::SERVICE_STATUSES)],
            'status' => ['sometimes', Rule::in(Hospital::STATUSES)],
            'emergency_beds_available' => ['sometimes', 'integer', 'min:0'],
        ]);

        if (isset($data['services'])) {
            $data['services'] = array_merge($hospital->services ?? [], array_intersect_key($data['services'], array_flip($keys)));
        }
        $hospital->update($data);

        return new HospitalResource($hospital);
    }
}
