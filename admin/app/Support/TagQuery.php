<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final class TagQuery
{
    /**
     * Select tags together with the number of models they are attached to.
     */
    public static function withUsage(Builder $query): Builder
    {
        return $query
            ->select('tags.*')
            ->selectSub(
                DB::table('taggables')->selectRaw('count(*)')->whereColumn('taggables.tag_id', 'tags.id'),
                'taggables_count',
            );
    }

    /**
     * @return list<string>
     */
    public static function locales(): array
    {
        $locales = config('tags-admin.locales', ['en']);

        return $locales === [] ? ['en'] : array_values($locales);
    }

    public static function primaryLocale(): string
    {
        return self::locales()[0];
    }
}
