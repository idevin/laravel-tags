<?php

use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);

    Route::get('/tags/stats', [TagController::class, 'stats']);
    Route::get('/tag-types', [TagController::class, 'types']);
    Route::post('/tags/reorder', [TagController::class, 'reorder']);
    Route::apiResource('tags', TagController::class);

    Route::apiResource('posts', PostController::class);
});
