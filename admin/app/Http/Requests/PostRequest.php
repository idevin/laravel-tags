<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $required = $this->isMethod('POST') ? 'required' : 'sometimes';

        return [
            'title' => [$required, 'string', 'max:200'],
            'body' => ['nullable', 'string', 'max:10000'],
            'tags' => ['sometimes', 'array', 'max:50'],
            'tags.*' => ['integer', 'distinct', 'exists:tags,id'],
        ];
    }
}
