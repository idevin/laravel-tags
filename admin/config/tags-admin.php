<?php

return [
    /*
     * Locales an administrator can translate tag names into.
     * The first locale is the primary one and is always required.
     */
    'locales' => array_values(array_filter(array_map('trim', explode(',', (string) env('TAGS_LOCALES', 'en,de,fr'))))),

    'per_page_max' => 100,
];
