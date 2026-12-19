<?php

namespace App\Http\Controllers;

use App\Http\Resources\DoctorResource;
use App\Http\Resources\SlotResource;
use App\Models\Doctor;
use App\Models\Slot;
use App\Services\SlotService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DoctorController extends Controller
{
    /**
     * GET /api/doctors?specialty=cardiology&hospital_id=1&date=2026-11-10&time=any|morning|afternoon&sort=earliest|rating|experience|name&q=
     */
    public function index(Request $request, SlotService $slots)
    {
        $filters = $request->validate([
            'specialty' => ['nullable', 'string', 'max:60'],
            'hospital_id' => ['nullable', 'integer'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'time' => ['nullable', Rule::in(['any', 'morning', 'afternoon'])],
            'sort' => ['nullable', Rule::in(['earliest', 'rating', 'experience', 'name'])],
            'q' => ['nullable', 'string', 'max:100'],
        ]);
        $filters['date'] ??= now()->toDateString();
        $filters['time'] ??= 'any';
        $filters['sort'] ??= 'earliest';
        ksort($filters);

        $data = $slots->remember('doctors:'.md5(json_encode($filters)), function () use ($filters) {
            $doctors = Doctor::query()
                ->with(['specialty', 'hospital'])
                ->when($filters['specialty'] ?? null, fn ($q, $slug) => $q->whereHas('specialty', fn ($s) => $s->where('slug', $slug)))
                ->when($filters['hospital_id'] ?? null, fn ($q, $id) => $q->where('hospital_id', $id))
                ->when($filters['q'] ?? null, function ($q, $term) {
                    $term = '%'.mb_strtolower($term).'%';
                    $q->where(fn ($w) => $w->whereRaw('LOWER(name) LIKE ?', [$term])
                        ->orWhereHas('specialty', fn ($s) => $s->whereRaw('LOWER(name) LIKE ?', [$term])->orWhereRaw('LOWER(practitioner) LIKE ?', [$term])));
                })
                ->get();

            [$start, $end] = $this->dayWindow($filters['date'], $filters['time']);
            $daySlots = Slot::query()->bookable()
                ->whereIn('doctor_id', $doctors->pluck('id'))
                ->whereBetween('starts_at', [$start, $end])
                ->orderBy('starts_at')
                ->get(['id', 'doctor_id', 'starts_at'])
                ->groupBy('doctor_id');

            foreach ($doctors as $doctor) {
                $own = $daySlots->get($doctor->id, collect());
                $doctor->available_count = $own->count();
                $doctor->first_available = $own->first()?->starts_at->format('H:i');
                $doctor->next_slots = $own->take(4)->map(fn ($s) => ['id' => $s->id, 'time' => $s->starts_at->format('H:i')])->values();
            }

            $sorted = match ($filters['sort']) {
                'rating' => $doctors->sortByDesc('rating'),
                'experience' => $doctors->sortByDesc('experience_years'),
                'name' => $doctors->sortBy('name'),
                default => $doctors->sortBy(fn ($d) => $d->first_available ?? '99:99'),
            };

            return DoctorResource::collection($sorted->values())->resolve();
        });

        return response()->json([
            'data' => $data,
            'meta' => [
                'date' => $filters['date'],
                'total_available' => collect($data)->sum('available_count'),
            ],
        ]);
    }

    public function show(Doctor $doctor)
    {
        return new DoctorResource($doctor->load(['specialty', 'hospital', 'reviews' => fn ($q) => $q->latest()->limit(5)]));
    }

    /** GET /api/doctors/{doctor}/availability?month=2026-11 → number of bookable slots per day. */
    public function availability(Request $request, Doctor $doctor, SlotService $slots)
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);
        $month = CarbonImmutable::createFromFormat('Y-m-d', ($request->input('month') ?? now()->format('Y-m')).'-01')->startOfMonth();

        $days = $slots->remember("availability:{$doctor->id}:{$month->format('Y-m')}", fn () => Slot::query()->bookable()
            ->where('doctor_id', $doctor->id)
            ->whereBetween('starts_at', [$month, $month->endOfMonth()])
            ->pluck('starts_at')
            ->countBy(fn ($d) => $d->format('Y-m-d'))
            ->all());

        return response()->json(['data' => ['month' => $month->format('Y-m'), 'days' => (object) $days]]);
    }

    /** GET /api/doctors/{doctor}/slots?date=2026-11-10 → every slot of the day with its availability. */
    public function slots(Request $request, Doctor $doctor, SlotService $slots)
    {
        $request->validate(['date' => ['required', 'date_format:Y-m-d']]);
        $date = $request->input('date');
        [$start, $end] = $this->dayWindow($date, 'any');

        $data = $slots->remember("slots:{$doctor->id}:{$date}", fn () => SlotResource::collection(
            $doctor->slots()->whereBetween('starts_at', [$start, $end])->where('status', '!=', Slot::BLOCKED)->orderBy('starts_at')->get()
        )->resolve());

        return response()->json(['data' => $data]);
    }

    /**
     * GET /api/slots/summary?specialty=&hospital_id=&doctor_id=&from=2026-11-09&days=7
     * Number of bookable slots per day — feeds the date strip ("14 times").
     */
    public function summary(Request $request, SlotService $slots)
    {
        $filters = $request->validate([
            'specialty' => ['nullable', 'string', 'max:60'],
            'hospital_id' => ['nullable', 'integer'],
            'doctor_id' => ['nullable', 'integer'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'days' => ['nullable', 'integer', 'min:1', 'max:31'],
            'time' => ['nullable', Rule::in(['any', 'morning', 'afternoon'])],
        ]);
        $from = CarbonImmutable::parse($filters['from'] ?? now()->toDateString())->startOfDay();
        $days = (int) ($filters['days'] ?? 7);
        $time = $filters['time'] ?? 'any';
        ksort($filters);

        $data = $slots->remember('summary:'.md5(json_encode($filters)), function () use ($filters, $from, $days, $time) {
            $counts = Slot::query()->bookable()
                ->whereBetween('starts_at', [$from, $from->addDays($days)->subSecond()])
                ->whereHas('doctor', function ($q) use ($filters) {
                    $q->when($filters['specialty'] ?? null, fn ($d, $slug) => $d->whereHas('specialty', fn ($s) => $s->where('slug', $slug)))
                        ->when($filters['hospital_id'] ?? null, fn ($d, $id) => $d->where('hospital_id', $id))
                        ->when($filters['doctor_id'] ?? null, fn ($d, $id) => $d->whereKey($id));
                })
                ->pluck('starts_at')
                ->filter(fn ($d) => $time === 'any' || ($time === 'morning' ? $d->hour < 12 : $d->hour >= 12))
                ->countBy(fn ($d) => $d->format('Y-m-d'));

            return collect(range(0, $days - 1))->map(fn ($i) => [
                'date' => $from->addDays($i)->toDateString(),
                'count' => (int) ($counts[$from->addDays($i)->toDateString()] ?? 0),
            ])->all();
        });

        return response()->json(['data' => $data]);
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable} */
    private function dayWindow(string $date, string $time): array
    {
        $day = CarbonImmutable::parse($date)->startOfDay();

        return match ($time) {
            'morning' => [$day, $day->setTime(11, 59, 59)],
            'afternoon' => [$day->setTime(12, 0), $day->endOfDay()],
            default => [$day, $day->endOfDay()],
        };
    }
}
