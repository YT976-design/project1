<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * PostGIS: a geography(Point) column kept in sync with latitude/longitude by a
 * trigger, plus a GiST index for fast ST_DWithin / ST_Distance queries.
 * On non-PostgreSQL drivers (e.g. SQLite in tests) this is a no-op and the
 * application falls back to a Haversine computation (see App\Services\GeoService).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('CREATE EXTENSION IF NOT EXISTS postgis');
        DB::statement('ALTER TABLE hospitals ADD COLUMN location geography(Point, 4326)');
        DB::statement('CREATE INDEX hospitals_location_gix ON hospitals USING GIST (location)');
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION hospitals_sync_location() RETURNS trigger AS $$
            BEGIN
                NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude::double precision, NEW.latitude::double precision), 4326)::geography;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER hospitals_sync_location_trg
                BEFORE INSERT OR UPDATE OF latitude, longitude ON hospitals
                FOR EACH ROW EXECUTE FUNCTION hospitals_sync_location();
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared('DROP TRIGGER IF EXISTS hospitals_sync_location_trg ON hospitals');
        DB::unprepared('DROP FUNCTION IF EXISTS hospitals_sync_location()');
        DB::statement('DROP INDEX IF EXISTS hospitals_location_gix');
        DB::statement('ALTER TABLE hospitals DROP COLUMN IF EXISTS location');
    }
};
