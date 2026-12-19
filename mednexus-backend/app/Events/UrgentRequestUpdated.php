<?php

namespace App\Events;

use App\Http\Resources\UrgentRequestResource;
use App\Models\UrgentRequest;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Staff changed the request (priority, status, response). The patient follows the
 * request on a channel named after its unguessable UUID; staff get the update too.
 */
class UrgentRequestUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public UrgentRequest $urgentRequest) {}

    public function broadcastOn(): array
    {
        return [
            new Channel('urgent.'.$this->urgentRequest->public_id),
            new PrivateChannel('staff.urgent'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'urgent.updated';
    }

    public function broadcastWith(): array
    {
        $this->urgentRequest->loadMissing('assignedHospital', 'responses.hospital', 'responses.author');

        // Patient-safe payload: no contact details, no photo paths.
        return ['request' => (new UrgentRequestResource($this->urgentRequest))->resolve()];
    }
}
