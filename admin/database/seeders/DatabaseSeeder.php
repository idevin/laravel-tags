<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $email = (string) env('ADMIN_EMAIL', 'admin@example.com');
        $password = env('ADMIN_PASSWORD');

        if (! $password && app()->environment('local', 'testing')) {
            $password = 'password';
        }

        if (! $password) {
            $this->command?->warn('ADMIN_PASSWORD is not set; skipping admin user creation.');
        } else {
            User::query()->updateOrCreate(
                ['email' => $email],
                ['name' => (string) env('ADMIN_NAME', 'Administrator'), 'password' => Hash::make((string) $password)],
            );
        }

        if (app()->environment('local') || env('SEED_DEMO_DATA', false)) {
            $this->call(DemoSeeder::class);
        }
    }
}
