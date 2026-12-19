<?php

namespace App\Events;

use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/** Lets the doctor's dashboard refresh "Patients for Today" without reloading. */
class AppointmentBooked implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Appointment $appointment) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('doctor.'.$this->appointment->doctor_id)];
    }

    public function broadcastAs(): string
    {
        return 'appointment.booked';
    }

    public function broadcastWith(): array
    {
        return ['appointment' => (new AppointmentResource($this->appointment))->resolve()];
    }
}
