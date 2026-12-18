<?php

namespace App\Http\Controllers;

use App\Models\Hospital;
use Illuminate\Http\Request;

class HospitalController extends Controller
{
    public function index()
    {
        return response()->json(Hospital::orderBy('id', 'asc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'address' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'status' => 'nullable|string|max:50',
            'distance' => 'nullable|string|max:50',
            'eta' => 'nullable|string|max:50',
            'services' => 'nullable|array',
        ]);

        $hospital = Hospital::create($validated);

        return response()->json($hospital, 201);
    }

    public function show($id)
    {
        return response()->json(Hospital::findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $hospital = Hospital::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'address' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'status' => 'nullable|string|max:50',
            'distance' => 'nullable|string|max:50',
            'eta' => 'nullable|string|max:50',
            'services' => 'nullable|array',
        ]);

        $hospital->update($validated);

        return response()->json($hospital);
    }

    public function destroy($id)
    {
        Hospital::findOrFail($id)->delete();

        return response()->json(['message' => 'Hospital deleted']);
    }
}