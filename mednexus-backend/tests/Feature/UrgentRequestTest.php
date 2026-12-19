<?php

namespace Tests\Feature;

use App\Events\UrgentRequestSubmitted;
use App\Events\UrgentRequestUpdated;
use App\Models\Hospital;
use App\Models\UrgentRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;

class UrgentRequestTest extends ApiTestCase
{
    public function test_patient_submits_request_and_staff_are_notified_in_real_time(): void
    {
        Event::fake([UrgentRequestSubmitted::class]);

        $res = $this->postJson('/api/urgent-requests', [
            'message' => 'I need an ambulance for a broken leg',
            'latitude' => 36.82, 'longitude' => 10.17,
        ])->assertCreated()
            ->assertJsonPath('data.priority', 'High')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('support.hotline', '190')
            ->assertJsonPath('support.nearest_hospital.name', 'Riverside Medical Center');

        $this->assertArrayNotHasKey('contact_phone', $res->json('data'));
        Event::assertDispatched(UrgentRequestSubmitted::class, fn ($e) => $e->broadcastOn()[0]->name === 'private-staff.urgent');
    }

    public function test_message_is_limited_to_500_characters_and_photo_must_be_an_image(): void
    {
        $this->postJson('/api/urgent-requests', ['message' => str_repeat('a', 501)])->assertJsonValidationErrors('message');
        $this->postJson('/api/urgent-requests', [
            'message' => 'Help please', 'photo' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf'),
        ])->assertJsonValidationErrors('photo');
    }

    public function test_photo_is_processed_and_only_visible_to_staff(): void
    {
        Storage::fake('local');
        $res = $this->post('/api/urgent-requests', [
            'message' => 'Burn on my arm', 'photo' => UploadedFile::fake()->image('burn.png', 2000, 1500),
        ], ['Accept' => 'application/json'])->assertCreated();

        $urgent = UrgentRequest::where('public_id', $res->json('data.id'))->firstOrFail();
        $this->assertStringEndsWith('photo.jpg', $urgent->photo_path);
        $this->assertNotNull($urgent->photo_thumb_path);
        [$w] = getimagesizefromstring(Storage::disk('local')->get($urgent->photo_path));
        $this->assertLessThanOrEqual(1600, $w);

        $this->get("/api/staff/urgent-requests/{$urgent->id}/photo", ['Accept' => 'application/json'])->assertUnauthorized();
        $this->actingAs($this->staffUser())->get("/api/staff/urgent-requests/{$urgent->id}/photo?thumb=1")->assertOk();
    }

    public function test_staff_queue_is_sorted_by_urgency(): void
    {
        foreach (['Low', 'High', 'Medium'] as $p) {
            UrgentRequest::create(['message' => "{$p} case", 'priority' => $p]);
        }

        $res = $this->actingAs($this->staffUser())->getJson('/api/staff/urgent-requests?sort=urgency')->assertOk();
        $this->assertSame(['High', 'Medium', 'Low'], collect($res->json('data'))->pluck('priority')->all());
    }

    public function test_staff_response_assigns_hospital_and_is_broadcast_to_the_patient(): void
    {
        $urgent = UrgentRequest::create(['message' => 'Severe abdominal pain', 'priority' => 'Medium', 'latitude' => 36.82, 'longitude' => 10.17]);
        $hospital = Hospital::where('slug', 'central-hospital')->firstOrFail();
        Event::fake([UrgentRequestUpdated::class]);

        $this->actingAs($this->staffUser())->postJson("/api/staff/urgent-requests/{$urgent->id}/respond", [
            'hospital_id' => $hospital->id,
            'message' => 'An ambulance is on its way.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'responded')
            ->assertJsonPath('data.assigned_hospital.name', 'Central Hospital');

        Event::assertDispatched(UrgentRequestUpdated::class, function (UrgentRequestUpdated $e) use ($urgent) {
            $names = collect($e->broadcastOn())->pluck('name');

            return $names->contains('urgent.'.$urgent->public_id)
                && $e->broadcastWith()['request']['responses'][0]['message'] === 'An ambulance is on its way.'
                && ! array_key_exists('contact_phone', $e->broadcastWith()['request']);
        });

        // The patient can also poll the status (e.g. after a page refresh).
        $this->getJson("/api/urgent-requests/{$urgent->public_id}")
            ->assertOk()->assertJsonPath('data.status', 'responded')->assertJsonCount(1, 'data.responses');
    }

    public function test_default_response_message_is_generated_when_empty(): void
    {
        $urgent = UrgentRequest::create(['message' => 'Fever', 'priority' => 'Low', 'latitude' => 36.82, 'longitude' => 10.17]);
        $hospital = Hospital::where('slug', 'riverside-medical-center')->firstOrFail();

        $res = $this->actingAs($this->staffUser())->postJson("/api/staff/urgent-requests/{$urgent->id}/respond", ['hospital_id' => $hospital->id]);
        $this->assertStringContainsString('Riverside Medical Center', $res->json('data.responses.0.message'));
        $this->assertNotNull($res->json('data.responses.0.eta_minutes'));
    }
}
