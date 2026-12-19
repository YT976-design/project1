<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('specialties', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('practitioner'); // e.g. "Cardiologist"
            $table->string('tagline')->nullable(); // e.g. "Heart health"
            $table->string('icon', 50)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('featured')->default(false);
            $table->timestamps();
        });

        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->foreignId('hospital_id')->constrained()->cascadeOnDelete();
            $table->foreignId('specialty_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('title')->nullable(); // e.g. "Consultant cardiologist"
            $table->string('email')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('photo_url')->nullable();
            $table->string('room', 20)->nullable();
            $table->string('floor', 20)->nullable();
            $table->string('wing')->nullable();
            $table->text('bio')->nullable();
            $table->string('quote')->nullable();
            $table->string('education')->nullable();
            $table->unsignedSmallInteger('experience_years')->default(0);
            $table->json('languages')->nullable();
            $table->decimal('rating', 2, 1)->default(0);
            $table->unsignedInteger('reviews_count')->default(0);
            $table->unsignedInteger('patients_count')->default(0);
            $table->boolean('verified')->default(true);
            $table->timestamps();

            $table->index(['specialty_id', 'hospital_id']);
        });

        Schema::create('doctor_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->string('author_name');
            $table->unsignedTinyInteger('rating');
            $table->text('comment')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctor_reviews');
        Schema::dropIfExists('doctors');
        Schema::dropIfExists('specialties');
    }
};
