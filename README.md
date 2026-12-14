<p align="center"><img src=".github/assets/readme-header.jpg" alt="laravel-tags header" width="100%"></p>

# Add tags and taggable behaviour to a Laravel app

[![Latest Version on Packagist](https://img.shields.io/packagist/v/spatie/laravel-tags.svg?style=flat-square)](https://packagist.org/packages/spatie/laravel-tags)
[![MIT Licensed](https://img.shields.io/badge/license-MIT-brightgreen.svg?style=flat-square)](LICENSE.md)
![GitHub Workflow Status](https://img.shields.io/github/workflow/status/spatie/laravel-tags/run-tests?label=tests)
[![Total Downloads](https://img.shields.io/packagist/dt/spatie/laravel-tags.svg?style=flat-square)](https://packagist.org/packages/spatie/laravel-tags)

This package offers taggable behaviour for your models. After the package is installed the only thing you have to do is add the `HasTags` trait to an Eloquent model to make it taggable. 

But we didn't stop with the regular tagging capabilities you find in every package. Laravel Tags comes with batteries included. Out of the box it has support for [translating tags](https://docs.spatie.be/laravel-tags/v4/advanced-usage/adding-translations), [multiple tag types](https://docs.spatie.be/laravel-tags/v4/advanced-usage/using-types) and [sorting capabilities](https://docs.spatie.be/laravel-tags/v4/advanced-usage/sorting-tags).

You'll find the documentation on https://spatie.be/docs/laravel-tags.

Here are some code examples:

```php
// create a model with some tags
$newsItem = NewsItem::create([
   'name' => 'The Article Title',
   'tags' => ['first tag', 'second tag'], //tags will be created if they don't exist
]);

// attaching tags
$newsItem->attachTag('third tag');
$newsItem->attachTag('third tag','some_type');
$newsItem->attachTags(['fourth tag', 'fifth tag']);
$newsItem->attachTags(['fourth_tag','fifth_tag'],'some_type');

// detaching tags
$newsItem->detachTags('third tag');
$newsItem->detachTags('third tag','some_type');
$newsItem->detachTags(['fourth tag', 'fifth tag']);
$newsItem->detachTags(['fourth tag', 'fifth tag'],'some_type');

// syncing tags
$newsItem->syncTags(['first tag', 'second tag']); // all other tags on this model will be detached

// syncing tags with a type
$newsItem->syncTagsWithType(['category 1', 'category 2'], 'categories'); 
$newsItem->syncTagsWithType(['topic 1', 'topic 2'], 'topics'); 

// retrieving tags with a type
$newsItem->tagsWithType('categories'); 
$newsItem->tagsWithType('topics'); 

// retrieving models that have any of the given tags
NewsItem::withAnyTags(['first tag', 'second tag'])->get();

// retrieve models that have all of the given tags
NewsItem::withAllTags(['first tag', 'second tag'])->get();

// translating a tag
$tag = Tag::findOrCreate('my tag');
$tag->setTranslation('name', 'fr', 'mon tag');
$tag->setTranslation('name', 'nl', 'mijn tag');
$tag->save();

// getting translations
$tag->translate('name'); //returns my name
$tag->translate('name', 'fr'); //returns mon tag (optional locale param)

// convenient translations through taggable models
$newsItem->tagsTranslated();// returns tags with slug_translated and name_translated properties
$newsItem->tagsTranslated('fr');// returns tags with slug_translated and name_translated properties set for specified locale

// using tag types
$tag = Tag::findOrCreate('tag 1', 'my type');

// tags have slugs
$tag = Tag::findOrCreate('yet another tag');
$tag->slug; //returns "yet-another-tag"

// tags are sortable
$tag = Tag::findOrCreate('my tag');
$tag->order_column; //returns 1
$tag2 = Tag::findOrCreate('another tag');
$tag2->order_column; //returns 2

// manipulating the order of tags
$tag->swapOrder($anotherTag);
```

Spatie is a webdesign agency based in Antwerp, Belgium. You'll find an overview of all our open source projects [on our website](https://spatie.be/opensource).

## Support us

[<img src="https://github-ads.s3.eu-central-1.amazonaws.com/laravel-tags.jpg?t=1" width="419px" />](https://spatie.be/github-ad-click/laravel-tags)

We invest a lot of resources into creating [best in class open source packages](https://spatie.be/open-source). You can support us by [buying one of our paid products](https://spatie.be/open-source/support-us).

We highly appreciate you sending us a postcard from your hometown, mentioning which of our package(s) you are using. You'll find our address on [our contact page](https://spatie.be/about-us). We publish all received postcards on [our virtual postcard wall](https://spatie.be/open-source/postcards).

## Requirements

This package requires Laravel 13, PHP 8.4 or higher, and a database that supports `json` fields (MySQL 8, MariaDB, PostgreSQL or SQLite).

## Installation

You can install the package via composer:

``` bash
composer require spatie/laravel-tags
```

The package will automatically register itself.

You can publish the migration with:
```bash
php artisan vendor:publish --provider="Spatie\Tags\TagsServiceProvider" --tag="tags-migrations"
```

After the migration has been published you can create the `tags` and `taggables` tables by running the migrations:

```bash
php artisan migrate
```

You can optionally publish the config file with:
```bash
php artisan vendor:publish --provider="Spatie\Tags\TagsServiceProvider" --tag="tags-config"
```

This is the contents of the published config file:

```php
return [

    /*
     * The given function generates a URL friendly "slug" from the tag name property before saving it.
     * Defaults to Str::slug (https://laravel.com/docs/5.8/helpers#method-str-slug)
     */
    'slugger' => null, 
];
```

## Documentation
You'll find the documentation on [https://docs.spatie.be/laravel-tags/v4](https://spatie.be/docs/laravel-tags).

Find yourself stuck using the package? Found a bug? Do you have general questions or suggestions for improving the `laravel-tags` package? Feel free to [create an issue on GitHub](https://github.com/spatie/laravel-tags/issues), we'll try to address it as soon as possible.

If you've found a bug regarding security please mail [freek@spatie.be](mailto:freek@spatie.be) instead of using the issue tracker.

## Testing

1. Copy `.env.example` to `.env` and fill in your database credentials.
2. Run `composer test`.

### Changelog

Please see [CHANGELOG](CHANGELOG.md) for more information what has changed recently.

## Tagwell admin app

The `admin/` folder holds **Tagwell**, a web admin for this package: a Laravel 13 JSON API plus a React 19 + TypeScript single-page app built with Vite. It requires the package from the repository root through a Composer path repository, so changes to `src/` show up immediately.

Features:

- Full CRUD for tags: translated names (EN/DE/FR by default, set `TAGS_LOCALES`), automatic slugs, types, `order_column`
- Filter by type, search, card grid or list view, drag-and-drop reordering (`POST /api/tags/reorder`)
- A demo `Post` model using `HasTags` to attach and detach tags
- Dark red glassmorphism design with animated buttons and a faint Mandelbrot background that reacts to hovers and clicks (still when `prefers-reduced-motion` is set)
- Cookie (Sanctum SPA) authentication with CSRF protection, login rate limiting, API throttling, form requests and API resources, security headers including a CSP

### Run it locally

```bash
scripts/dev-start.sh   # installs missing dependencies, migrates + seeds SQLite, builds assets, serves on http://127.0.0.1:8077
scripts/dev-stop.sh    # stops the background server
```

Set `PORT=...` to use another port. The local seeder creates `admin@example.com` / `password` and demo tags. For hot reload run `npm run dev` in `admin/` next to `php artisan serve`.

### Tests

```bash
composer test                       # package (set DB_CONNECTION=sqlite DB_DATABASE=:memory: to skip MySQL)
cd admin && php artisan test        # API feature and unit tests
cd admin && npm test                # Vitest + Testing Library
cd admin && npm run typecheck
```

## Deployment

GitHub Actions:

| Workflow | What it does |
| --- | --- |
| `run-tests.yml` | Package tests on PHP 8.4/8.5 with Laravel 13 (lowest and stable deps) against MySQL 8.4 and SQLite, plus `composer audit` |
| `admin-app.yml` | Admin API tests, `composer audit`, `npm audit`, typecheck, Vitest, Vite build, shellcheck |
| `deploy.yml` | On push to `main` (or manually): runs the admin checks, then rsyncs the repository with the built assets to the server and runs `deploy/scripts/deploy.sh` over SSH |

The deploy job only runs when these repository secrets exist (Settings > Secrets and variables > Actions); without them it is skipped with a notice:

| Secret | Required | Example |
| --- | --- | --- |
| `DEPLOY_HOST` | yes | `203.0.113.10` |
| `DEPLOY_USER` | yes | `deploy` (owns `DEPLOY_PATH`, may run `sudo systemctl` for the app units) |
| `DEPLOY_SSH_KEY` | yes | private key whose public key is in the user's `authorized_keys` |
| `DEPLOY_PATH` | yes | `/var/www/laraveltags` |
| `DEPLOY_PORT` | no | `22` |
| `DEPLOY_KNOWN_HOSTS` | no | output of `ssh-keyscan -H host`; when empty the host key is scanned on each run |

### Server setup

```bash
git clone https://github.com/idevin/laravel-tags /var/www/laraveltags
cd /var/www/laraveltags
cp deploy/config.env.example deploy/config.env      # domain, user, PHP version, TLS
sudo deploy/scripts/install.sh --with-packages      # nginx, PHP-FPM pool, systemd units, .env
sudoedit admin/.env                                 # database, APP_URL, SANCTUM_STATEFUL_DOMAINS, ADMIN_*
sudo deploy/scripts/deploy.sh                       # composer, assets, migrations, caches
sudo -u www-data php admin/artisan db:seed --force  # first administrator from ADMIN_EMAIL / ADMIN_PASSWORD
sudo deploy/scripts/start.sh
```

Ops scripts in `deploy/scripts` (all idempotent and shellcheck-clean): `install.sh`, `deploy.sh`, `start.sh`, `stop.sh` (`--all` also stops nginx and PHP-FPM), `restart.sh`, `status.sh`. Templates: `deploy/systemd` (queue worker, scheduler service + timer), `deploy/nginx` (HTTP and HTTPS sites with security headers, gzip and static caching), `deploy/php-fpm/pool.conf`, and `admin/.env.production.example`.

## Contributing

Please see [CONTRIBUTING](CONTRIBUTING.md) for details.

## Security

If you discover any security related issues, please email freek@spatie.be instead of using the issue tracker.

## Postcardware

You're free to use this package, but if it makes it to your production environment we highly appreciate you sending us a postcard from your hometown, mentioning which of our package(s) you are using.

Our address is: Spatie, Kruikstraat 22, 2018 Antwerp, Belgium.

We publish all received postcards [on our company website](https://spatie.be/en/opensource/postcards).

## Credits

- [Freek Van der Herten](https://github.com/freekmurze)
- [All Contributors](../../contributors)

## License

The MIT License (MIT). Please see [License File](LICENSE.md) for more information.
