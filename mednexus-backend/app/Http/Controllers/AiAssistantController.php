<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Proxies the MedNexus AI assistant (FastAPI + LangGraph + Qdrant RAG service).
 * Keeping it behind Laravel means auth/roles/rate limits stay in one place.
 */
class AiAssistantController extends Controller
{
    public function chat(Request $request)
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
            'history' => ['nullable', 'array', 'max:20'],
            'history.*.role' => ['required_with:history', 'in:user,assistant'],
            'history.*.content' => ['required_with:history', 'string', 'max:4000'],
            'locale' => ['nullable', 'in:en,fr,ar'],
        ]);

        try {
            $response = Http::baseUrl(config('services.ai.url'))
                ->timeout(config('services.ai.timeout'))
                ->withHeaders(array_filter(['X-Internal-Key' => config('services.ai.key')]))
                ->acceptJson()
                ->post('/chat', [
                    'question' => $data['message'],
                    'history' => $data['history'] ?? [],
                    'role' => $request->user()->role,
                    'locale' => $data['locale'] ?? $request->user()->locale ?? 'en',
                ]);
        } catch (ConnectionException $e) {
            Log::warning('AI service unreachable', ['error' => $e->getMessage()]);

            return response()->json(['message' => 'The AI assistant is temporarily unavailable. Please try again shortly.'], 503);
        }

        if ($response->failed()) {
            Log::warning('AI service error', ['status' => $response->status(), 'body' => $response->body()]);

            return response()->json(['message' => 'The AI assistant could not answer this question right now.'], 502);
        }

        return response()->json(['data' => $response->json()]);
    }
}
