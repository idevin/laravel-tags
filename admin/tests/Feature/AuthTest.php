<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function a_user_can_log_in_and_out(): void
    {
        $user = User::factory()->create(['email' => 'ilya@example.com']);

        $this->postJson('/login', ['email' => 'ilya@example.com', 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('data.email', 'ilya@example.com');

        $this->assertAuthenticatedAs($user);

        $this->getJson('/api/user')->assertOk()->assertJsonPath('data.id', $user->id);

        $this->postJson('/logout')->assertNoContent();
        $this->assertGuest('web');
    }

    #[Test]
    public function wrong_credentials_are_rejected(): void
    {
        User::factory()->create(['email' => 'ilya@example.com']);

        $this->postJson('/login', ['email' => 'ilya@example.com', 'password' => 'nope'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->assertGuest();
    }

    #[Test]
    public function login_is_rate_limited(): void
    {
        User::factory()->create(['email' => 'ilya@example.com']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/login', ['email' => 'ilya@example.com', 'password' => 'nope'])->assertUnprocessable();
        }

        $this->postJson('/login', ['email' => 'ilya@example.com', 'password' => 'password'])->assertTooManyRequests();
    }

    #[Test]
    public function the_spa_shell_is_served_with_security_headers(): void
    {
        $this->withoutVite();

        $this->get('/tags')
            ->assertOk()
            ->assertSee('<div id="root"></div>', false)
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeader('Content-Security-Policy');
    }

    #[Test]
    public function the_api_sends_security_headers_too(): void
    {
        $this->getJson('/api/tags')->assertUnauthorized()->assertHeader('X-Frame-Options', 'DENY');
    }
}
