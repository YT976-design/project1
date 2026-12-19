<?php

namespace App\Notifications;

use App\Models\Appointment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AppointmentReminder extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Appointment $appointment) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $a = $this->appointment->loadMissing('doctor.hospital');

        return (new MailMessage)
            ->subject('Reminder: appointment '.$a->starts_at->format('D j M, H:i'))
            ->greeting('Hello '.$a->patient_name.',')
            ->line('This is a reminder of your appointment with '.$a->doctor->name.'.')
            ->line('When: '.$a->starts_at->format('l j F Y, H:i'))
            ->line('Where: '.$a->doctor->hospital->name)
            ->line('Reference: '.$a->reference);
    }
}
