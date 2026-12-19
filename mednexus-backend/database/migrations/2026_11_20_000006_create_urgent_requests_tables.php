<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('urgent_requests', function (Blueprint $table) {
            $table->id();
            // Unguessable id given to the (anonymous) patient to follow the request.
            $table->uuid('public_id')->unique();
            $table->string('patient_name')->nullable();
            $table->string('contact_phone', 50)->nullable();
            $table->string('message', 500);
            $table->string('photo_path')->nullable();
            $table->string('photo_thumb_path')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('location_label')->nullable();
            // High | Medium | Low
            $table->string('priority', 10)->default('Medium')->index();
            // pending | in_review | responded | closed
            $table->string('status', 20)->default('pending')->index();
            $table->foreignId('assigned_hospital_id')->nullable()->constrained('hospitals')->nullOnDelete();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('responded_at')->nullable();
            $table->timestamps();
        });

        Schema::create('urgent_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('urgent_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('hospital_id')->nullable()->constrained()->nullOnDelete();
            $table->text('message');
            $table->unsignedSmallInteger('eta_minutes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('urgent_responses');
        Schema::dropIfExists('urgent_requests');
    }
};
