<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndexTagsRequest;
use App\Http\Requests\ReorderTagsRequest;
use App\Http\Requests\StoreTagRequest;
use App\Http\Requests\UpdateTagRequest;
use App\Http\Resources\TagResource;
use App\Support\TagQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Spatie\Tags\Tag;

class TagController extends Controller
{
    public function index(IndexTagsRequest $request): AnonymousResourceCollection
    {
        $query = TagQuery::withUsage(Tag::query());

        if ($request->filled('type')) {
            $type = (string) $request->string('type');
            $type === '__none' ? $query->whereNull('type') : $query->where('type', $type);
        }

        if ($request->filled('search')) {
            $query->containing((string) $request->string('search'));
        }

        $sort = $request->validated('sort') ?? 'order_column';
        $direction = $request->validated('direction') ?? 'asc';

        $sort === 'name'
            ? $query->orderBy('name->'.app()->getLocale(), $direction)
            : $query->orderBy($sort, $direction);

        $query->orderBy('tags.id');

        $perPage = (int) ($request->validated('per_page') ?? 50);

        return TagResource::collection($query->paginate($perPage)->withQueryString());
    }

    public function store(StoreTagRequest $request): JsonResponse
    {
        $tag = DB::transaction(function () use ($request) {
            $tag = new Tag;
            $tag->setTranslations('name', $request->names());
            $tag->type = $request->validated('type');
            $tag->save();

            if ($request->validated('order_column') !== null) {
                $tag->order_column = (int) $request->validated('order_column');
                $tag->save();
            }

            return $tag;
        });

        return (new TagResource($this->reload($tag)))->response()->setStatusCode(201);
    }

    public function show(Tag $tag): TagResource
    {
        return new TagResource($this->reload($tag));
    }

    public function update(UpdateTagRequest $request, Tag $tag): TagResource
    {
        if ($request->has('name')) {
            $names = $request->names();
            $tag->replaceTranslations('name', $names);

            foreach (array_diff(array_keys($tag->getTranslations('slug')), array_keys($names)) as $locale) {
                $tag->forgetTranslation('slug', $locale);
            }
        }

        if ($request->exists('type')) {
            $tag->type = $request->validated('type');
        }

        if ($request->validated('order_column') !== null) {
            $tag->order_column = (int) $request->validated('order_column');
        }

        $tag->save();

        return new TagResource($this->reload($tag));
    }

    public function destroy(Tag $tag): Response
    {
        $tag->delete();

        return response()->noContent();
    }

    public function reorder(ReorderTagsRequest $request): Response
    {
        Tag::setNewOrder($request->validated('ids'));

        return response()->noContent();
    }

    public function types(): JsonResponse
    {
        $types = Tag::query()
            ->selectRaw('type, count(*) as total')
            ->groupBy('type')
            ->orderBy('type')
            ->get()
            ->map(fn ($row) => ['type' => $row->type, 'total' => (int) $row->total]);

        return response()->json(['data' => $types]);
    }

    public function stats(): JsonResponse
    {
        return response()->json(['data' => [
            'tags' => Tag::query()->count(),
            'types' => Tag::query()->whereNotNull('type')->distinct()->count('type'),
            'tagged_items' => DB::table('taggables')->count(),
            'locales' => TagQuery::locales(),
        ]]);
    }

    private function reload(Tag $tag): Tag
    {
        return TagQuery::withUsage(Tag::query())->findOrFail($tag->getKey());
    }
}
