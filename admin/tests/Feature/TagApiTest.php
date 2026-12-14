<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Tags\Tag;
use Tests\TestCase;

class TagApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->create());
    }

    private function tag(string $name, ?string $type = null, array $extra = []): Tag
    {
        $tag = new Tag;
        $tag->setTranslations('name', ['en' => $name] + $extra);
        $tag->type = $type;
        $tag->save();

        return $tag;
    }

    #[Test]
    public function guests_cannot_reach_the_api(): void
    {
        auth()->logout();

        $this->getJson('/api/tags')->assertUnauthorized();
        $this->postJson('/api/tags', ['name' => ['en' => 'X']])->assertUnauthorized();
    }

    #[Test]
    public function it_lists_tags_in_order_with_usage_counts(): void
    {
        $laravel = $this->tag('Laravel', 'topic');
        $this->tag('News', 'category');
        Post::factory()->create()->attachTag($laravel);

        $this->getJson('/api/tags')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Laravel')
            ->assertJsonPath('data.0.slug', 'laravel')
            ->assertJsonPath('data.0.taggables_count', 1)
            ->assertJsonPath('data.1.order_column', 2)
            ->assertJsonStructure(['data' => [['id', 'name', 'slug', 'translations' => ['name', 'slug'], 'type', 'order_column', 'taggables_count']], 'meta' => ['total']]);
    }

    #[Test]
    public function it_filters_by_type_and_searches_by_name(): void
    {
        $this->tag('Laravel', 'topic');
        $this->tag('Lavender', 'color');
        $this->tag('News', 'category');

        $this->getJson('/api/tags?type=color')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Lavender');
        $this->getJson('/api/tags?search=la')->assertJsonCount(2, 'data');
        $this->getJson('/api/tags?search=LARA&type=topic')->assertJsonCount(1, 'data');
    }

    #[Test]
    public function it_validates_list_parameters(): void
    {
        $this->getJson('/api/tags?sort=password&per_page=5000')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sort', 'per_page']);
    }

    #[Test]
    public function it_creates_a_translated_tag_with_an_automatic_slug(): void
    {
        $this->postJson('/api/tags', [
            'name' => ['en' => '  Design Systems ', 'de' => 'Designsysteme', 'fr' => ''],
            'type' => 'Topic',
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Design Systems')
            ->assertJsonPath('data.slug', 'design-systems')
            ->assertJsonPath('data.type', 'topic')
            ->assertJsonPath('data.translations.name.de', 'Designsysteme')
            ->assertJsonPath('data.translations.slug.de', 'designsysteme')
            ->assertJsonMissingPath('data.translations.name.fr');

        $this->assertSame(1, Tag::query()->count());
    }

    #[Test]
    public function it_honours_an_explicit_order_column(): void
    {
        $this->tag('First');

        $this->postJson('/api/tags', ['name' => ['en' => 'Second'], 'order_column' => 40])
            ->assertCreated()
            ->assertJsonPath('data.order_column', 40);
    }

    #[Test]
    public function it_rejects_invalid_tags(): void
    {
        $this->postJson('/api/tags', [])->assertUnprocessable()->assertJsonValidationErrors(['name', 'name.en']);

        $this->postJson('/api/tags', [
            'name' => ['en' => str_repeat('a', 101), 'xx' => 'Unknown locale'],
            'type' => 'not valid!',
            'order_column' => -1,
        ])->assertUnprocessable()->assertJsonValidationErrors(['name', 'name.en', 'type', 'order_column']);
    }

    #[Test]
    public function it_rejects_duplicate_names_within_the_same_type(): void
    {
        $this->tag('Laravel', 'topic');

        $this->postJson('/api/tags', ['name' => ['en' => 'Laravel'], 'type' => 'topic'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name.en']);

        $this->postJson('/api/tags', ['name' => ['en' => 'Laravel'], 'type' => 'category'])->assertCreated();
    }

    #[Test]
    public function it_ignores_mass_assignment_of_unknown_attributes(): void
    {
        $this->postJson('/api/tags', ['name' => ['en' => 'Safe'], 'id' => 999, 'created_at' => '2000-01-01'])
            ->assertCreated();

        $this->assertNull(Tag::find(999));
    }

    #[Test]
    public function it_shows_a_tag(): void
    {
        $tag = $this->tag('Crimson', 'color', ['de' => 'Karmesinrot']);

        $this->getJson("/api/tags/{$tag->id}")
            ->assertOk()
            ->assertJsonPath('data.translations.name.de', 'Karmesinrot');

        $this->getJson('/api/tags/9999')->assertNotFound();
    }

    #[Test]
    public function it_updates_translations_type_and_order(): void
    {
        $tag = $this->tag('Crimson', 'color', ['de' => 'Karmesin']);

        $this->putJson("/api/tags/{$tag->id}", [
            'name' => ['en' => 'Deep Crimson', 'fr' => 'Cramoisi'],
            'type' => 'palette',
            'order_column' => 7,
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Deep Crimson')
            ->assertJsonPath('data.slug', 'deep-crimson')
            ->assertJsonPath('data.type', 'palette')
            ->assertJsonPath('data.order_column', 7)
            ->assertJsonPath('data.translations.name.fr', 'Cramoisi')
            ->assertJsonMissingPath('data.translations.name.de')
            ->assertJsonMissingPath('data.translations.slug.de');
    }

    #[Test]
    public function a_partial_update_keeps_other_fields(): void
    {
        $tag = $this->tag('Crimson', 'color');

        $this->patchJson("/api/tags/{$tag->id}", ['order_column' => 3])
            ->assertOk()
            ->assertJsonPath('data.name', 'Crimson')
            ->assertJsonPath('data.type', 'color');

        $this->patchJson("/api/tags/{$tag->id}", ['type' => ''])->assertOk()->assertJsonPath('data.type', null);
    }

    #[Test]
    public function updating_cannot_collide_with_another_tag(): void
    {
        $this->tag('Laravel', 'topic');
        $other = $this->tag('PHP', 'topic');

        $this->putJson("/api/tags/{$other->id}", ['name' => ['en' => 'Laravel']])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name.en']);

        $this->putJson("/api/tags/{$other->id}", ['name' => ['en' => 'PHP']])->assertOk();
    }

    #[Test]
    public function it_deletes_a_tag_and_its_attachments(): void
    {
        $tag = $this->tag('Temporary');
        Post::factory()->create()->attachTag($tag);

        $this->deleteJson("/api/tags/{$tag->id}")->assertNoContent();

        $this->assertNull(Tag::find($tag->id));
        $this->assertDatabaseCount('taggables', 0);
    }

    #[Test]
    public function it_reorders_tags(): void
    {
        $a = $this->tag('A');
        $b = $this->tag('B');
        $c = $this->tag('C');

        $this->postJson('/api/tags/reorder', ['ids' => [$c->id, $a->id, $b->id]])->assertNoContent();

        $this->getJson('/api/tags')->assertJsonPath('data.0.name', 'C')->assertJsonPath('data.2.name', 'B');

        $this->postJson('/api/tags/reorder', ['ids' => [$a->id, $a->id, 999]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['ids.0', 'ids.2']);
    }

    #[Test]
    public function it_reports_types_and_stats(): void
    {
        $this->tag('A', 'topic');
        $this->tag('B', 'topic');
        $this->tag('C', 'color');
        $this->tag('D');

        $this->getJson('/api/tag-types')
            ->assertOk()
            ->assertJsonFragment(['type' => 'topic', 'total' => 2])
            ->assertJsonFragment(['type' => 'color', 'total' => 1]);

        $this->getJson('/api/tags/stats')
            ->assertOk()
            ->assertJsonPath('data.tags', 4)
            ->assertJsonPath('data.types', 2)
            ->assertJsonPath('data.locales', ['en', 'de', 'fr']);
    }

    #[Test]
    public function names_are_returned_verbatim_for_the_client_to_escape(): void
    {
        $this->postJson('/api/tags', ['name' => ['en' => '<script>alert(1)</script>']])
            ->assertCreated()
            ->assertJsonPath('data.name', '<script>alert(1)</script>')
            ->assertJsonPath('data.slug', 'scriptalert1script');
    }
}
