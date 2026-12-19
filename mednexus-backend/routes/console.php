<?php

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Hospital;
use App\Models\User;
use App\Notifications\AppointmentReminder;
use App\Services\SlotService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Schedule;

Artisan::command('slots:generate {--days= : Number of days ahead}', function (SlotService $slots) {
    $days = (int) ($this->option('days') ?: config('mednexus.slot_days_ahead'));
    $total = 0;
    Doctor::query()->each(function (Doctor $doctor) use ($slots, $days, &$total) {
        $total += $slots->generateForDoctor($doctor, now()->startOfDay(), $days);
    });
    $this->info("Created {$total} new slots for the next {$days} days.");
})->purpose('Generate 20-minute appointment slots for every doctor');

Artisan::command('appointments:send-reminders', function () {
    $count = 0;
    Appointment::query()
        ->whereIn('status', [Appointment::PENDING, Appointment::CONFIRMED])
        ->whereNull('reminder_sent_at')
        ->whereNotNull('patient_email')
        ->whereBetween('starts_at', [now(), now()->addDay()])
        ->each(function (Appointment $appointment) use (&$count) {
            Notification::route('mail', $appointment->patient_email)->notify(new AppointmentReminder($appointment));
            $appointment->update(['reminder_sent_at' => now()]);
            $count++;
        });
    $this->info("Queued {$count} reminder(s).");
})->purpose('Queue reminder e-mails for appointments in the next 24 hours');

Artisan::command('mednexus:approve-user {email}', function (string $email) {
    $user = User::where('email', strtolower($email))->first();
    if (! $user) {
        $this->error('No user with this e-mail.');

        return 1;
    }
    $user->update(['is_active' => true]);
    $this->info("{$user->name} ({$user->role}) can now sign in.");
})->purpose('Activate a professional account requested from the sign-up page');

Schedule::command('appointments:send-reminders')->hourly();
Schedule::command('slots:generate')->dailyAt('00:30');

Artisan::command('mednexus:seed-if-empty', function () {
    if (Hospital::query()->exists()) {
        $this->info('Database already seeded.');

        return;
    }
    $this->call('db:seed', ['--force' => true]);
})->purpose('Seed the illustrative demo data on first start (used by Docker)');
