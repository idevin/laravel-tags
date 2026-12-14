<?php

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware(['guest', 'throttle:login'])->name('login.attempt');
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

// The React single-page app handles every other path.
Route::view('/{any?}', 'app')->where('any', '^(?!api|sanctum|up|build).*$')->name('app');
