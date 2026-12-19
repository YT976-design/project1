<?php

namespace App\Notifications;

use App\Models\Appointment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AppointmentConfirmation extends Notification implements ShouldQueue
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
            ->subject('MedNexus appointment request '.$a->reference)
            ->greeting('Hello '.$a->patient_name.',')
            ->line('Your appointment request has been received.')
            ->line('Doctor: '.$a->doctor->name)
            ->line('When: '.$a->starts_at->format('l j F Y, H:i'))
            ->line('Where: '.$a->doctor->hospital->name.' — '.$a->doctor->hospital->address)
            ->line('Reference: '.$a->reference)
            ->line('Please confirm with the hospital. In a medical emergency, call your local emergency number.');
    }
}
