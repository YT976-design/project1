<?php

return [
    // Where password-reset links and other user-facing links point to.
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:4200'),

    // Shown to patients on the urgent page. 190 is the SAMU number in Tunisia.
    'emergency_hotline' => env('EMERGENCY_HOTLINE', '190'),

    // Appointment slot configuration.
    'slot_minutes' => 20,
    'slot_days_ahead' => (int) env('SLOT_DAYS_AHEAD', 45),
    'working_hours' => [
        // weekday (1 = Monday ... 7 = Sunday) => list of [start, end] periods
        1 => [['09:00', '12:00'], ['14:00', '17:00']],
        2 => [['09:00', '12:00'], ['14:00', '17:00']],
        3 => [['09:00', '12:00'], ['14:00', '17:00']],
        4 => [['09:00', '12:00'], ['14:00', '17:00']],
        5 => [['09:00', '12:00'], ['14:00', '16:00']],
        6 => [['09:00', '12:00']],
    ],

    // Cache TTL for doctor lists / slot lists (seconds).
    'cache_ttl' => (int) env('MEDNEXUS_CACHE_TTL', 300),

    // Average urban travel speed used to estimate ETA from distance.
    'average_speed_kmh' => 35,

    // Hospital services shown on the staff dashboard (key => label).
    'services' => [
        'ambulance' => 'Ambulance 24/7',
        'irm' => 'IRM',
        'scanner' => 'Scanner (CT)',
        'laboratory' => 'Laboratory Tests',
        'emergency_beds' => 'Emergency Beds',
    ],
];
