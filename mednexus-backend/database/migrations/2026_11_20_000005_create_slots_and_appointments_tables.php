<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            // available | booked | blocked
            $table->string('status', 20)->default('available');
            $table->timestamps();

            // A doctor can never have two slots starting at the same time.
            $table->unique(['doctor_id', 'starts_at']);
            $table->index(['status', 'starts_at']);
        });

        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 20)->unique();
            $table->foreignId('slot_id')->constrained()->restrictOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->nullable()->constrained()->nullOnDelete();
            $table->string('patient_name');
            $table->string('patient_email')->nullable();
            $table->string('patient_phone', 50)->nullable();
            $table->string('reason')->nullable();
            // consultation | follow-up
            $table->string('type', 20)->default('consultation');
            // Pending | Confirmed | Cancelled | Completed
            $table->string('status', 20)->default('Pending');
            $table->dateTime('starts_at');
            $table->text('notes')->nullable();
            $table->timestamp('reminder_sent_at')->nullable();
            $table->timestamps();

            $table->index(['doctor_id', 'starts_at']);
        });

        // Database-level guarantee against double booking: at most one
        // non-cancelled appointment per slot. Partial indexes are supported by
        // both PostgreSQL and SQLite.
        DB::statement("CREATE UNIQUE INDEX appointments_active_slot_unique ON appointments (slot_id) WHERE status <> 'Cancelled'");
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('slots');
    }
};
