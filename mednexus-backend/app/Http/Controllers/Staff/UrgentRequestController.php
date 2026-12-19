<?php

namespace App\Http\Controllers\Staff;

use App\Events\UrgentRequestUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\UrgentRequestResource;
use App\Models\Hospital;
use App\Models\UrgentRequest;
use App\Services\GeoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class UrgentRequestController extends Controller
{
    /** GET /api/staff/urgent-requests?status=open|all|pending|...&sort=urgency|recent */
    public function index(Request $request, GeoService $geo)
    {
        $request->validate([
            'status' => ['nullable', Rule::in(array_merge(['open', 'all'], UrgentRequest::STATUSES))],
            'sort' => ['nullable', Rule::in(['urgency', 'recent'])],
        ]);
        $status = $request->input('status', 'open');

        $query = UrgentRequest::query()->with('assignedHospital', 'latestResponse');
        match ($status) {
            'all' => null,
            'open' => $query->where('status', '!=', 'closed'),
            default => $query->where('status', $status),
        };
        if ($request->input('sort', 'urgency') === 'urgency') {
            $query->orderByRaw("CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END");
        }
        $requests = $query->orderByDesc('created_at')->limit(100)->get();

        // Distance from the staff member's hospital, when both points are known.
        $hospital = $request->user()->hospital;
        if ($hospital) {
            $requests->each(function (UrgentRequest $r) use ($geo, $hospital) {
                if ($r->latitude !== null && $r->longitude !== null) {
                    $r->distance_km = round($geo->haversineKm($hospital->latitude, $hospital->longitude, $r->latitude, $r->longitude), 1);
                }
            });
        }

        return response()->json([
            'data' => $requests->map(fn ($r) => (new UrgentRequestResource($r))->forStaff()->resolve()),
            'meta' => ['open_count' => UrgentRequest::where('status', '!=', 'closed')->count()],
        ]);
    }

    public function show(UrgentRequest $urgentRequest)
    {
        $urgentRequest->load('assignedHospital', 'responses.hospital', 'responses.author', 'latestResponse');
        if ($urgentRequest->status === 'pending') {
            $urgentRequest->update(['status' => 'in_review']);
            UrgentRequestUpdated::dispatch($urgentRequest);
        }

        return response()->json(['data' => (new UrgentRequestResource($urgentRequest))->forStaff()->resolve()]);
    }

    /** PATCH — change priority or status (e.g. close). */
    public function update(Request $request, UrgentRequest $urgentRequest)
    {
        $data = $request->validate([
            'priority' => ['sometimes', Rule::in(UrgentRequest::PRIORITIES)],
            'status' => ['sometimes', Rule::in(UrgentRequest::STATUSES)],
        ]);
        $urgentRequest->update($data + ['handled_by' => $request->user()->id]);
        UrgentRequestUpdated::dispatch($urgentRequest);

        return response()->json(['data' => (new UrgentRequestResource($urgentRequest->load('assignedHospital', 'latestResponse')))->forStaff()->resolve()]);
    }

    /** POST /api/staff/urgent-requests/{id}/respond — assign a hospital and message the patient in real time. */
    public function respond(Request $request, UrgentRequest $urgentRequest, GeoService $geo)
    {
        $data = $request->validate([
            'hospital_id' => ['required', 'integer', 'exists:hospitals,id'],
            'message' => ['nullable', 'string', 'max:1000'],
            'eta_minutes' => ['nullable', 'integer', 'min:1', 'max:600'],
        ]);
        $hospital = Hospital::findOrFail($data['hospital_id']);

        $eta = $data['eta_minutes'] ?? (($urgentRequest->latitude !== null && $urgentRequest->longitude !== null)
            ? $geo->etaMinutes($geo->haversineKm($urgentRequest->latitude, $urgentRequest->longitude, $hospital->latitude, $hospital->longitude))
            : null);

        $message = trim((string) ($data['message'] ?? '')) ?: $this->defaultMessage($hospital, $eta);

        $urgentRequest->responses()->create([
            'user_id' => $request->user()->id,
            'hospital_id' => $hospital->id,
            'message' => $message,
            'eta_minutes' => $eta,
        ]);
        $urgentRequest->update([
            'assigned_hospital_id' => $hospital->id,
            'handled_by' => $request->user()->id,
            'status' => 'responded',
            'responded_at' => now(),
        ]);

        $urgentRequest->unsetRelation('responses')->unsetRelation('assignedHospital');
        UrgentRequestUpdated::dispatch($urgentRequest);

        return response()->json([
            'data' => (new UrgentRequestResource($urgentRequest->load('assignedHospital', 'responses.hospital', 'responses.author', 'latestResponse')))->forStaff()->resolve(),
        ]);
    }

    /** GET /api/staff/urgent-requests/{id}/photo[?thumb=1] — photos are private, staff only. */
    public function photo(Request $request, UrgentRequest $urgentRequest)
    {
        $path = $request->boolean('thumb') ? ($urgentRequest->photo_thumb_path ?? $urgentRequest->photo_path) : $urgentRequest->photo_path;
        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, null, ['Cache-Control' => 'private, max-age=300']);
    }

    private function defaultMessage(Hospital $hospital, ?int $eta): string
    {
        $parts = ["{$hospital->name} has been assigned to your request."];
        if ($hospital->serviceStatus('ambulance') !== 'Unavailable' && $eta) {
            $parts[] = "An ambulance is available in your area. Estimated arrival time: {$eta}–".($eta + 4).' minutes.';
        }
        $parts[] = "If you need immediate hospital care, please head to the Emergency Department at {$hospital->name}".($hospital->address ? " ({$hospital->address})." : '.');

        return implode(' ', $parts);
    }
}
