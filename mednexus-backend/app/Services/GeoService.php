<?php

namespace App\Services;

use App\Models\Hospital;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Distance-based hospital search.
 *
 * On PostgreSQL + PostGIS the distance is computed in the database with
 * ST_Distance / ST_DWithin on a GiST-indexed geography column. On any other
 * driver (SQLite for tests / quick local runs) we fall back to Haversine in PHP.
 */
class GeoService
{
    private const EARTH_RADIUS_KM = 6371.0088;

    public function usesPostgis(): bool
    {
        return DB::getDriverName() === 'pgsql';
    }

    /**
     * @param  callable(Builder):void|null  $scope  extra filters on the hospitals query
     * @return Collection<int, Hospital> hospitals with `distance_km` and `eta_minutes` attributes, nearest first
     */
    public function nearbyHospitals(float $lat, float $lng, ?float $radiusKm = null, ?callable $scope = null, int $limit = 20): Collection
    {
        $query = Hospital::query();
        if ($scope) {
            $scope($query);
        }

        if ($this->usesPostgis()) {
            $point = 'ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography';
            $query->select('hospitals.*')
                ->selectRaw("ST_Distance(location, {$point}) / 1000.0 AS distance_km", [$lng, $lat]);
            if ($radiusKm !== null) {
                $query->whereRaw("ST_DWithin(location, {$point}, ?)", [$lng, $lat, $radiusKm * 1000]);
            }
            $hospitals = $query->orderBy('distance_km')->limit($limit)->get();
        } else {
            $hospitals = $query->get()
                ->each(fn (Hospital $h) => $h->setAttribute('distance_km', $this->haversineKm($lat, $lng, $h->latitude, $h->longitude)))
                ->when($radiusKm !== null, fn (Collection $c) => $c->filter(fn ($h) => $h->distance_km <= $radiusKm))
                ->sortBy('distance_km')
                ->take($limit)
                ->values();
        }

        return $hospitals->each(function (Hospital $h) {
            $km = round((float) $h->distance_km, 1);
            $h->setAttribute('distance_km', $km);
            $h->setAttribute('eta_minutes', $this->etaMinutes($km));
        });
    }

    public function nearestHospital(float $lat, float $lng, ?callable $scope = null): ?Hospital
    {
        return $this->nearbyHospitals($lat, $lng, null, $scope, 1)->first();
    }

    public function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return self::EARTH_RADIUS_KM * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }

    /** Rough urban driving estimate (illustrative, not for navigation). */
    public function etaMinutes(float $km): int
    {
        $speed = (float) config('mednexus.average_speed_kmh', 35);

        return max(2, (int) ceil($km / $speed * 60) + 2);
    }
}
