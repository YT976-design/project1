<?php

namespace Tests\Feature;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class HospitalSearchTest extends ApiTestCase
{
    public function test_hospitals_are_sorted_by_distance_with_eta(): void
    {
        $res = $this->getJson('/api/hospitals?lat=36.8190&lng=10.1660')->assertOk();
        $distances = collect($res->json('data'))->pluck('distance_km');

        $this->assertSame('Riverside Medical Center', $res->json('data.0.name'));
        $this->assertEquals($distances->sort()->values()->all(), $distances->all());
        $this->assertIsInt($res->json('data.0.eta_minutes'));
    }

    public function test_radius_name_and_service_filters(): void
    {
        $near = $this->getJson('/api/hospitals?lat=36.8190&lng=10.1660&radius_km=3')->json('data');
        $this->assertTrue(collect($near)->every(fn ($h) => $h['distance_km'] <= 3));

        $this->getJson('/api/hospitals?q=lake')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Lakeside Clinic');

        $irm = collect($this->getJson('/api/hospitals?service=irm')->json('data'));
        $this->assertTrue($irm->every(fn ($h) => collect($h['services'])->firstWhere('key', 'irm')['status'] !== 'Unavailable'));
        $this->assertFalse($irm->pluck('name')->contains('Lakeside Clinic'));
    }

    public function test_specialties_and_articles_are_public(): void
    {
        $this->getJson('/api/specialties')->assertOk()->assertJsonFragment(['slug' => 'cardiology', 'practitioner' => 'Cardiologist']);
        $this->getJson('/api/articles')->assertOk();
    }

    public function test_ai_chat_is_proxied_for_professionals_and_degrades_gracefully(): void
    {
        Http::fake(['*/chat' => Http::response(['answer' => 'Use ACE inhibitors…', 'sources' => []])]);
        $user = $this->doctorUser();

        $this->postJson('/api/ai/chat', ['message' => 'hi'])->assertUnauthorized();
        $this->actingAs($user)->postJson('/api/ai/chat', ['message' => 'Treatment options for hypertension?'])
            ->assertOk()->assertJsonPath('data.answer', 'Use ACE inhibitors…');

        Http::fake(['*/chat' => fn () => throw new ConnectionException('down')]);
        $this->actingAs($user)->postJson('/api/ai/chat', ['message' => 'hello'])->assertStatus(503);
    }
}
