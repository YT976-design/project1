<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

// New / updated urgent requests for the medical staff dashboard.
Broadcast::channel('staff.urgent', fn (User $user) => $user->isStaff());

// A doctor's own schedule updates.
Broadcast::channel('doctor.{doctorId}', fn (User $user, int $doctorId) => $user->isDoctor() && $user->doctor?->id === $doctorId);

// Patients follow their own request on the public channel "urgent.{uuid}";
// the UUID is only known to the patient who created it.
