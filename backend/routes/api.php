<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TeamController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => ['status' => 'ok']);

// Auth & identity
Route::post('/login', [AuthController::class, 'login']);
Route::get('/users', [AuthController::class, 'switchable']);

// Dashboard slice
Route::get('/dashboard', [DashboardController::class, 'index']);
Route::get('/projects', [ProjectController::class, 'index']);
Route::get('/team', [TeamController::class, 'index']);
Route::get('/notifications', [NotificationController::class, 'index']);
Route::get('/reports', [ReportController::class, 'index']);

// Kanban
Route::get('/tasks', [TaskController::class, 'board']);
Route::patch('/tasks/{id}/move', [TaskController::class, 'move']);
Route::patch('/tasks/{id}/toggle', [TaskController::class, 'toggle']);
