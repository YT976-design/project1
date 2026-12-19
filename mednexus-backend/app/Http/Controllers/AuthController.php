<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', Str::lower($credentials['email']))->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => __('These credentials do not match our records.')]);
        }
        if (! $user->is_active) {
            throw ValidationException::withMessages(['email' => __('Your account is awaiting verification by an administrator.')]);
        }

        $token = $user->createToken('mednexus-web', [$user->role])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user->load('hospital', 'doctor')),
        ]);
    }

    /**
     * Healthcare professionals can request an account. It stays inactive until an
     * administrator approves it (php artisan mednexus:approve-user email@example.com),
     * so nobody can self-grant access to patient data.
     */
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')],
            'password' => ['required', 'confirmed', PasswordRule::min(8)->letters()->numbers()],
            'role' => ['required', Rule::in(User::ROLES)],
            'phone' => ['nullable', 'string', 'max:50'],
            'hospital_id' => ['nullable', 'integer', 'exists:hospitals,id'],
        ]);

        User::create([
            'name' => trim($data['first_name'].' '.$data['last_name']),
            'email' => Str::lower($data['email']),
            'password' => $data['password'],
            'role' => $data['role'],
            'phone' => $data['phone'] ?? null,
            'hospital_id' => $data['hospital_id'] ?? null,
            'is_active' => false,
        ]);

        return response()->json([
            'message' => __('Account request received. You will be able to sign in once an administrator has verified your professional credentials.'),
        ], 201);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user()->load('hospital', 'doctor'));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => __('Signed out.')]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        Password::sendResetLink(['email' => Str::lower($request->string('email'))]);

        // Same answer whether or not the account exists (no user enumeration).
        return response()->json([
            'message' => __('If an account exists for this email, a password reset link has been sent.'),
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)->letters()->numbers()],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                $user->tokens()->delete();
                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => __($status)]);
        }

        return response()->json(['message' => __('Your password has been reset. You can now sign in.')]);
    }
}
