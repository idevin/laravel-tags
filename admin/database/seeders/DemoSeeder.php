<?php

namespace Database\Seeders;

use App\Models\Post;
use Illuminate\Database\Seeder;
use Spatie\Tags\Tag;

class DemoSeeder extends Seeder
{
    /** @var list<array{0: array<string, string>, 1: string}> */
    private const TAGS = [
        [['en' => 'Laravel', 'de' => 'Laravel', 'fr' => 'Laravel'], 'topic'],
        [['en' => 'Tutorials', 'de' => 'Anleitungen'], 'category'],
        [['en' => 'Eloquent'], 'topic'],
        [['en' => 'Crimson', 'de' => 'Karmesinrot', 'fr' => 'Cramoisi'], 'color'],
        [['en' => 'Release Notes', 'fr' => 'Notes de version'], 'category'],
        [['en' => 'Security', 'de' => 'Sicherheit'], 'topic'],
        [['en' => 'React'], 'topic'],
        [['en' => 'Burgundy', 'de' => 'Burgunderrot'], 'color'],
        [['en' => 'News', 'de' => 'Neuigkeiten', 'fr' => 'Actualités'], 'category'],
        [['en' => 'Testing'], 'topic'],
        [['en' => 'Scarlet', 'fr' => 'Écarlate'], 'color'],
        [['en' => 'DevOps'], 'category'],
    ];

    public function run(): void
    {
        $tags = collect(self::TAGS)->map(function (array $definition) {
            [$names, $type] = $definition;

            $tag = Tag::findFromString($names['en'], $type, 'en') ?? new Tag;
            $tag->setTranslations('name', $names);
            $tag->type = $type;
            $tag->save();

            return $tag;
        });

        if (Post::query()->exists()) {
            return;
        }

        $titles = [
            'Shipping Laravel 13 with zero downtime',
            'Testing Eloquent scopes the easy way',
            'A crimson design system for admin panels',
            'Security checklist for SPA cookie auth',
            'Release notes: tags admin 1.0',
            'React 19 forms without the boilerplate',
        ];

        foreach ($titles as $index => $title) {
            $post = Post::create(['title' => $title, 'body' => 'Demo content for '.$title.'.']);
            $post->syncTags($tags->shuffle()->take(2 + $index % 3)->all());
        }
    }
}
