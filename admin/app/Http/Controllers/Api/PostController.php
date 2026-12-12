<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PostRequest;
use App\Http\Resources\PostResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Spatie\Tags\Tag;

class PostController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'tag' => ['nullable', 'integer'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $posts = Post::query()
            ->with('tags')
            ->when($request->filled('tag'), fn ($query) => $query->whereHas(
                'tags',
                fn ($tags) => $tags->where('tags.id', $request->integer('tag')),
            ))
            ->latest('id')
            ->paginate($request->integer('per_page', 20));

        return PostResource::collection($posts);
    }

    public function store(PostRequest $request): JsonResponse
    {
        $post = Post::create($request->safe()->only(['title', 'body']));
        $post->syncTags(Tag::findMany($request->validated('tags', [])));

        return (new PostResource($post->load('tags')))->response()->setStatusCode(201);
    }

    public function show(Post $post): PostResource
    {
        return new PostResource($post->load('tags'));
    }

    public function update(PostRequest $request, Post $post): PostResource
    {
        $post->update($request->safe()->only(['title', 'body']));

        if ($request->has('tags')) {
            $post->syncTags(Tag::findMany($request->validated('tags')));
        }

        return new PostResource($post->load('tags'));
    }

    public function destroy(Post $post): Response
    {
        $post->tags()->detach();
        $post->delete();

        return response()->noContent();
    }
}
