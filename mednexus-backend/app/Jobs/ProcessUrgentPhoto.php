<?php

namespace App\Jobs;

use App\Models\UrgentRequest;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * Normalises an uploaded emergency photo off the request path:
 * re-encodes it (which strips EXIF/GPS metadata), caps its size, and makes a thumbnail.
 */
class ProcessUrgentPhoto implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public int $urgentRequestId) {}

    public function handle(): void
    {
        $request = UrgentRequest::find($this->urgentRequestId);
        if (! $request?->photo_path || ! function_exists('imagecreatefromstring')) {
            return;
        }

        $disk = Storage::disk('local');
        $source = @imagecreatefromstring($disk->get($request->photo_path));
        if (! $source) {
            Log::warning('Urgent photo could not be decoded', ['id' => $request->id]);

            return;
        }

        $base = 'urgent/'.$request->public_id;
        $disk->put("{$base}/photo.jpg", $this->encode($source, 1600));
        $disk->put("{$base}/thumb.jpg", $this->encode($source, 360));
        imagedestroy($source);

        if ($request->photo_path !== "{$base}/photo.jpg") {
            $disk->delete($request->photo_path);
        }
        $request->forceFill([
            'photo_path' => "{$base}/photo.jpg",
            'photo_thumb_path' => "{$base}/thumb.jpg",
        ])->save();
    }

    private function encode(\GdImage $image, int $maxSide): string
    {
        $w = imagesx($image);
        $h = imagesy($image);
        $scale = min(1, $maxSide / max($w, $h));
        $nw = max(1, (int) round($w * $scale));
        $nh = max(1, (int) round($h * $scale));

        $canvas = imagecreatetruecolor($nw, $nh);
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopyresampled($canvas, $image, 0, 0, 0, 0, $nw, $nh, $w, $h);

        ob_start();
        imagejpeg($canvas, null, 82);
        imagedestroy($canvas);

        return (string) ob_get_clean();
    }
}
