<?php

namespace App\Http\Controllers;

use App\Http\Resources\HospitalResource;
use App\Models\Hospital;
use App\Services\GeoService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HospitalController extends Controller
{
    /**
     * GET /api/hospitals?lat=&lng=&radius_km=&q=&service=&status=
     * With coordinates, results are sorted by distance (PostGIS) and include distance_km / eta_minutes.
     */
    public function index(Request $request, GeoService $geo)
    {
        $filters = $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90', 'required_with:lng'],
            'lng' => ['nullable', 'numeric', 'between:-180,180', 'required_with:lat'],
            'radius_km' => ['nullable', 'numeric', 'min:0.1', 'max:500'],
            'q' => ['nullable', 'string', 'max:100'],
            'service' => ['nullable', Rule::in(array_keys(config('mednexus.services')))],
            'status' => ['nullable', Rule::in(Hospital::STATUSES)],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $scope = function (Builder $query) use ($filters) {
            if (! empty($filters['q'])) {
                $term = '%'.mb_strtolower($filters['q']).'%';
                $query->where(fn ($q) => $q->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(district) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(city) LIKE ?', [$term]));
            }
            if (! empty($filters['status'])) {
                $query->where('status', $filters['status']);
            }
        };

        $limit = (int) ($filters['limit'] ?? 20);

        $hospitals = isset($filters['lat'])
            ? $geo->nearbyHospitals((float) $filters['lat'], (float) $filters['lng'], isset($filters['radius_km']) ? (float) $filters['radius_km'] : null, $scope, 200)
            : Hospital::query()->tap($scope)->orderBy('name')->get();

        // Service availability is a JSON map; filter in PHP so it works on every driver.
        if (! empty($filters['service'])) {
            $hospitals = $hospitals->filter(fn (Hospital $h) => $h->serviceStatus($filters['service']) !== 'Unavailable')->values();
        }

        return HospitalResource::collection($hospitals->take($limit));
    }

    public function show(Hospital $hospital)
    {
        return new HospitalResource($hospital);
    }
}
