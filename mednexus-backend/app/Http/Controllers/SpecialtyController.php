<?php

namespace App\Http\Controllers;

use App\Http\Resources\SpecialtyResource;
use App\Models\Specialty;
use App\Services\SlotService;

class SpecialtyController extends Controller
{
    public function index(SlotService $slots)
    {
        $data = $slots->remember('specialties', fn () => SpecialtyResource::collection(
            Specialty::withCount('doctors')->orderBy('sort_order')->get()
        )->resolve());

        return response()->json(['data' => $data]);
    }
}
