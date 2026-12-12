<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Tags\Tag;
use Tests\TestCase;

class PostApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->create());
    }

    #[Test]
    public function it_creates_a_post_with_tags(): void
    {
        $tags = Tag::findOrCreate(['Laravel', 'React'], 'topic');

        $this->postJson('/api/posts', ['title' => 'Hello', 'body' => 'World', 'tags' => $tags->pluck('id')->all()])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Hello')
            ->assertJsonCount(2, 'data.tags');
    }

    #[Test]
    public function it_syncs_tags_on_update_and_filters_by_tag(): void
    {
        [$laravel, $react] = Tag::findOrCreate(['Laravel', 'React'], 'topic')->all();
        $post = Post::factory()->create();
        $post->attachTag($laravel);
        Post::factory()->create();

        $this->putJson("/api/posts/{$post->id}", ['tags' => [$react->id]])
            ->assertOk()
            ->assertJsonCount(1, 'data.tags')
            ->assertJsonPath('data.tags.0.name', 'React');

        $this->getJson("/api/posts?tag={$react->id}")->assertJsonCount(1, 'data');
        $this->getJson('/api/posts')->assertJsonCount(2, 'data');
    }

    #[Test]
    public function it_validates_posts(): void
    {
        $this->postJson('/api/posts', ['tags' => [999]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'tags.0']);
    }

    #[Test]
    public function it_deletes_a_post(): void
    {
        $post = Post::factory()->create();
        $post->attachTag('Laravel');

        $this->deleteJson("/api/posts/{$post->id}")->assertNoContent();
        $this->assertDatabaseCount('posts', 0);
        $this->assertDatabaseCount('taggables', 0);
    }
}
