<?php

namespace App\Http\Requests;

use App\Support\TagQuery;
use Spatie\Tags\Tag;

class UpdateTagRequest extends StoreTagRequest
{
    protected function nameRequirement(): string
    {
        return 'sometimes';
    }

    public function rules(): array
    {
        $rules = parent::rules();
        $rules['name'][] = 'required';
        $rules['name.'.TagQuery::primaryLocale()][0] = 'required_with:name';

        return $rules;
    }

    protected function currentTag(): ?Tag
    {
        $tag = $this->route('tag');

        return $tag instanceof Tag ? $tag : null;
    }
}
