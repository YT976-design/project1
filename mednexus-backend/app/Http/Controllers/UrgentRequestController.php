<?php

namespace App\Http\Controllers;

use App\Events\UrgentRequestSubmitted;
use App\Http\Resources\HospitalResource;
use App\Http\Resources\UrgentRequestResource;
use App\Jobs\ProcessUrgentPhoto;
use App\Models\UrgentRequest;
use App\Services\GeoService;
use App\Services\UrgencyTriage;
use Illuminate\Http\Request;

class UrgentRequestController extends Controller
{
    /** POST /api/urgent-requests (multipart) — anonymous patients. */
    public function store(Request $request, UrgencyTriage $triage, GeoService $geo)
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'min:5', 'max:500'],
            'photo' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:8192'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:longitude'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:latitude'],
            'location_label' => ['nullable', 'string', 'max:255'],
            'patient_name' => ['nullable', 'string', 'max:120'],
            'contact_phone' => ['nullable', 'string', 'regex:/^[0-9+()\-\s]{6,20}$/'],
        ]);

        // Give staff a readable place name when only GPS coordinates were shared.
        if (empty($data['location_label']) && isset($data['latitude'], $data['longitude'])) {
            $near = $geo->nearestHospital((float) $data['latitude'], (float) $data['longitude']);
            $data['location_label'] = $near ? 'Near '.($near->district ?? $near->name) : null;
        }

        $urgent = UrgentRequest::create([
            'message' => $data['message'],
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'location_label' => $data['location_label'] ?? null,
            'patient_name' => $data['patient_name'] ?? null,
            'contact_phone' => $data['contact_phone'] ?? null,
            'priority' => $triage->classify($data['message']),
            'status' => 'pending',
        ]);

        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('urgent/'.$urgent->public_id, 'local');
            $urgent->update(['photo_path' => $path]);
            ProcessUrgentPhoto::dispatch($urgent->id);
        }

        UrgentRequestSubmitted::dispatch($urgent);

        return response()->json([
            'data' => (new UrgentRequestResource($urgent->load('assignedHospital', 'responses')))->resolve(),
            'support' => $this->supportInfo($urgent, $geo),
        ], 201);
    }

    /** GET /api/urgent-requests/{publicId} — lets the patient resume after a refresh. */
    public function show(string $publicId, GeoService $geo)
    {
        $urgent = UrgentRequest::where('public_id', $publicId)
            ->with('assignedHospital', 'responses.hospital', 'responses.author')
            ->firstOrFail();

        return response()->json([
            'data' => (new UrgentRequestResource($urgent))->resolve(),
            'support' => $this->supportInfo($urgent, $geo),
        ]);
    }

    /** GET /api/emergency-info?lat=&lng= — hotline + nearest emergency department. */
    public function info(Request $request, GeoService $geo)
    {
        $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
        ]);
        $nearest = $request->filled(['lat', 'lng'])
            ? $geo->nearestHospital((float) $request->input('lat'), (float) $request->input('lng'))
            : null;

        return response()->json(['data' => [
            'hotline' => config('mednexus.emergency_hotline'),
            'nearest_hospital' => $nearest ? new HospitalResource($nearest) : null,
        ]]);
    }

    private function supportInfo(UrgentRequest $urgent, GeoService $geo): array
    {
        $nearest = ($urgent->latitude !== null && $urgent->longitude !== null)
            ? $geo->nearestHospital($urgent->latitude, $urgent->longitude)
            : null;

        return [
            'hotline' => config('mednexus.emergency_hotline'),
            'nearest_hospital' => $nearest ? (new HospitalResource($nearest))->resolve() : null,
            'transport_available' => $nearest ? $nearest->serviceStatus('ambulance') !== 'Unavailable' : null,
        ];
    }
}
