<?php

namespace Tests\Unit;

use App\Http\Resources\TagResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Tags\Tag;
use Tests\TestCase;

class TagResourceTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function it_falls_back_to_the_primary_locale(): void
    {
        $tag = new Tag;
        $tag->setTranslations('name', ['en' => 'Crimson', 'de' => 'Karmesinrot']);
        $tag->save();

        app()->setLocale('fr');
        $data = (new TagResource($tag))->toArray(Request::create('/'));

        $this->assertSame('Crimson', $data['name']);
        $this->assertSame('crimson', $data['slug']);
        $this->assertSame(0, $data['taggables_count']);
    }
}
