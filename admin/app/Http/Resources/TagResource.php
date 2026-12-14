<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Spatie\Tags\Tag;

/**
 * @mixin Tag
 */
class TagResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $locale = app()->getLocale();

        return [
            'id' => $this->id,
            'name' => $this->getTranslation('name', $locale, true),
            'slug' => $this->getTranslation('slug', $locale, true),
            'translations' => [
                'name' => (object) $this->getTranslations('name'),
                'slug' => (object) $this->getTranslations('slug'),
            ],
            'type' => $this->type,
            'order_column' => $this->order_column,
            'taggables_count' => (int) ($this->taggables_count ?? 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
