<?php

namespace App\Events;

use App\Http\Resources\UrgentRequestResource;
use App\Models\UrgentRequest;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/** A patient sent a new urgent request: push it to every connected staff dashboard. */
class UrgentRequestSubmitted implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public UrgentRequest $urgentRequest) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('staff.urgent')];
    }

    public function broadcastAs(): string
    {
        return 'urgent.submitted';
    }

    public function broadcastWith(): array
    {
        $this->urgentRequest->loadMissing('assignedHospital', 'latestResponse');

        return ['request' => (new UrgentRequestResource($this->urgentRequest))->forStaff()->resolve()];
    }
}
