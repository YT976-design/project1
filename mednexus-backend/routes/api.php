<?php

use App\Http\Controllers\AiAssistantController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\ArticleController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Doctor\DashboardController;
use App\Http\Controllers\DoctorController;
use App\Http\Controllers\HospitalController;
use App\Http\Controllers\SpecialtyController;
use App\Http\Controllers\Staff\HospitalServicesController;
use App\Http\Controllers\Staff\UrgentRequestController as StaffUrgentRequestController;
use App\Http\Controllers\UrgentRequestController;
use Illuminate\Support\Facades\Route;

/*
| Authentication (doctors & medical staff — Sanctum bearer tokens)
*/
Route::prefix('auth')->group(function () {
    Route::middleware('throttle:auth')->group(function () {
        Route::post('login', [AuthController::class, 'login']);
        Route::post('register', [AuthController::class, 'register']);
        Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('reset-password', [AuthController::class, 'resetPassword']);
    });
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

/*
| Public patient endpoints (no sign-in required)
*/
Route::get('specialties', [SpecialtyController::class, 'index']);
Route::get('hospitals', [HospitalController::class, 'index']);
Route::get('hospitals/{hospital}', [HospitalController::class, 'show']);
Route::get('doctors', [DoctorController::class, 'index']);
Route::get('doctors/{doctor}', [DoctorController::class, 'show']);
Route::get('doctors/{doctor}/availability', [DoctorController::class, 'availability']);
Route::get('doctors/{doctor}/slots', [DoctorController::class, 'slots']);
Route::get('slots/summary', [DoctorController::class, 'summary']);
Route::post('appointments', [AppointmentController::class, 'store'])->middleware('throttle:booking');
Route::get('articles', [ArticleController::class, 'index']);
Route::get('emergency-info', [UrgentRequestController::class, 'info']);
Route::post('urgent-requests', [UrgentRequestController::class, 'store'])->middleware('throttle:urgent');
Route::get('urgent-requests/{publicId}', [UrgentRequestController::class, 'show'])->whereUuid('publicId');

/*
| Authenticated professional endpoints
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::post('ai/chat', [AiAssistantController::class, 'chat'])->middleware(['role:doctor,staff', 'throttle:ai']);

    Route::prefix('doctor')->middleware('role:doctor')->group(function () {
        Route::get('appointments', [DashboardController::class, 'appointments']);
        Route::patch('appointments/{appointment}', [DashboardController::class, 'updateAppointment']);
        Route::get('patients', [DashboardController::class, 'patients']);
        Route::get('patients/{patient}/history', [DashboardController::class, 'history']);
        Route::post('patients/{patient}/records', [DashboardController::class, 'addRecord']);
        Route::get('slots', [DashboardController::class, 'slots']);
        Route::post('follow-ups', [DashboardController::class, 'followUp']);
    });

    Route::prefix('staff')->middleware('role:staff')->group(function () {
        Route::get('urgent-requests', [StaffUrgentRequestController::class, 'index']);
        Route::get('urgent-requests/{urgentRequest}', [StaffUrgentRequestController::class, 'show']);
        Route::patch('urgent-requests/{urgentRequest}', [StaffUrgentRequestController::class, 'update']);
        Route::post('urgent-requests/{urgentRequest}/respond', [StaffUrgentRequestController::class, 'respond']);
        Route::get('urgent-requests/{urgentRequest}/photo', [StaffUrgentRequestController::class, 'photo']);
        Route::get('hospital', [HospitalServicesController::class, 'show']);
        Route::patch('hospital/services', [HospitalServicesController::class, 'update']);
    });
});
