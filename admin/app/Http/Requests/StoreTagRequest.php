<?php

namespace App\Http\Requests;

use App\Support\TagQuery;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;
use Spatie\Tags\Tag;

class StoreTagRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $name = $this->input('name');

        if (is_array($name)) {
            $this->merge([
                'name' => array_map(fn ($value) => is_string($value) ? trim($value) : $value, $name),
            ]);
        }

        if (is_string($this->input('type'))) {
            $type = trim($this->input('type'));
            $this->merge(['type' => $type === '' ? null : mb_strtolower($type)]);
        }
    }

    public function rules(): array
    {
        $locales = TagQuery::locales();

        return [
            'name' => [$this->nameRequirement(), 'array:'.implode(',', $locales)],
            'name.'.TagQuery::primaryLocale() => [$this->nameRequirement(), 'string', 'min:1', 'max:100'],
            'name.*' => ['nullable', 'string', 'max:100'],
            'type' => ['nullable', 'string', 'max:50', 'regex:/^[a-z0-9][a-z0-9_-]*$/'],
            'order_column' => ['nullable', 'integer', 'min:0', 'max:1000000'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.'.TagQuery::primaryLocale().'.required' => 'The '.strtoupper(TagQuery::primaryLocale()).' name is required.',
            'type.regex' => 'The type may only contain lowercase letters, numbers, dashes and underscores.',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty() || ! $this->has('name')) {
                    return;
                }

                $locale = TagQuery::primaryLocale();
                $type = $this->has('type') ? $this->input('type') : $this->currentTag()?->type;

                $existing = Tag::findFromString((string) $this->input("name.{$locale}"), $type, $locale);

                if ($existing && $existing->getKey() !== $this->currentTag()?->getKey()) {
                    $validator->errors()->add("name.{$locale}", 'A tag with this name and type already exists.');
                }
            },
        ];
    }

    /**
     * Non-empty, trimmed translations keyed by locale.
     *
     * @return array<string, string>
     */
    public function names(): array
    {
        return array_filter(
            (array) $this->validated('name', []),
            fn ($value) => is_string($value) && $value !== '',
        );
    }

    protected function nameRequirement(): string
    {
        return 'required';
    }

    protected function currentTag(): ?Tag
    {
        return null;
    }
}
