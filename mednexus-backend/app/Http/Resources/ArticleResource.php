<?php

namespace App\Http\Resources;

use App\Models\Article;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Article */
class ArticleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'source' => $this->source,
            'url' => $this->url,
            'category' => $this->category,
            'theme' => $this->theme,
            'summary' => $this->summary,
            'published_at' => $this->published_at->toIso8601String(),
        ];
    }
}
