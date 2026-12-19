<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;

class AuthTest extends ApiTestCase
{
    public function test_professional_can_log_in_and_receives_role(): void
    {
        User::factory()->create(['email' => 'doc@test.dev', 'password' => 'Password123', 'role' => 'doctor']);

        $this->postJson('/api/auth/login', ['email' => 'doc@test.dev', 'password' => 'Password123'])
            ->assertOk()
            ->assertJsonPath('user.role', 'doctor')
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']]);
    }

    public function test_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'doc@test.dev', 'password' => 'Password123']);

        $this->postJson('/api/auth/login', ['email' => 'doc@test.dev', 'password' => 'nope'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_registration_creates_inactive_account_that_cannot_sign_in_until_approved(): void
    {
        $this->postJson('/api/auth/register', [
            'first_name' => 'Ada', 'last_name' => 'Lovelace', 'email' => 'ada@test.dev', 'role' => 'staff',
            'password' => 'Secret123', 'password_confirmation' => 'Secret123',
        ])->assertCreated();

        $this->postJson('/api/auth/login', ['email' => 'ada@test.dev', 'password' => 'Secret123'])->assertStatus(422);

        $this->artisan('mednexus:approve-user', ['email' => 'ada@test.dev'])->assertSuccessful();
        $this->postJson('/api/auth/login', ['email' => 'ada@test.dev', 'password' => 'Secret123'])->assertOk();
    }

    public function test_forgot_password_sends_link_without_revealing_accounts(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'doc@test.dev']);

        $this->postJson('/api/auth/forgot-password', ['email' => 'doc@test.dev'])->assertOk();
        $this->postJson('/api/auth/forgot-password', ['email' => 'unknown@test.dev'])->assertOk();

        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $n) use ($user) {
            $this->postJson('/api/auth/reset-password', [
                'token' => $n->token, 'email' => $user->email,
                'password' => 'NewPass123', 'password_confirmation' => 'NewPass123',
            ])->assertOk();

            return true;
        });
        $this->postJson('/api/auth/login', ['email' => 'doc@test.dev', 'password' => 'NewPass123'])->assertOk();
    }

    public function test_roles_are_enforced(): void
    {
        $doctor = $this->doctorUser();
        $staff = $this->staffUser();

        $this->getJson('/api/staff/urgent-requests')->assertUnauthorized();
        $this->actingAs($doctor)->getJson('/api/staff/urgent-requests')->assertForbidden();
        $this->actingAs($staff)->getJson('/api/doctor/appointments')->assertForbidden();
        $this->actingAs($staff)->getJson('/api/staff/urgent-requests')->assertOk();
        $this->actingAs($doctor)->getJson('/api/doctor/appointments')->assertOk();
    }
}
