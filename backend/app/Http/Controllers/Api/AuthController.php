<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /** POST /api/login — verify a seeded user (password = "password"). */
    public function login(Request $request)
    {
        $data = $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $user = DB::table('users')->where('email', $data['email'])->where('is_active', 1)->first();

        if (!$user || !$user->password_hash || !Hash::check($data['password'], $user->password_hash)) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        DB::table('users')->where('id', $user->id)->update(['last_login_at' => now()]);

        return response()->json(['user' => Present::user($user)]);
    }

    /** GET /api/users — the three role archetypes for the topbar role switcher. */
    public function switchable()
    {
        $emails = ['admin@pearls.test', 'morgan@pearls.test', 'jordan@pearls.test'];
        $users = DB::table('users')->whereIn('email', $emails)->get()
            ->sortBy(fn ($u) => array_search($u->email, $emails))
            ->map(fn ($u) => Present::user($u))
            ->values();

        return response()->json(['users' => $users]);
    }
}
