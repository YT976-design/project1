<?php

namespace App\Http\Controllers;

use App\Http\Resources\ArticleResource;
use App\Models\Article;
use Illuminate\Http\Request;

class ArticleController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'category' => ['nullable', 'string', 'max:50'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        return ArticleResource::collection(
            Article::query()
                ->when($request->input('category'), fn ($q, $c) => $q->where('category', $c))
                ->orderByDesc('published_at')
                ->paginate((int) $request->input('per_page', 10))
        );
    }
}
