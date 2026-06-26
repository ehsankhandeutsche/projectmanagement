<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    /** GET /api/notifications?user_id=2 */
    public function index(Request $request)
    {
        $userId = (int) $request->query('user_id', 2);

        $accent = [
            'budget_alert'        => ['bg' => '#FFFDF5', 'accent' => '#C8A84B'],
            'task_assigned'       => ['bg' => '#F0F9FF', 'accent' => '#3B82F6'],
            'milestone_completed' => ['bg' => '#F0FDF4', 'accent' => '#22C55E'],
        ];

        $rows = DB::table('notifications')
            ->where('user_id', $userId)
            ->orderByDesc('created_at')
            ->limit(8)
            ->get(['type', 'title', 'body', 'is_read', 'created_at']);

        $items = $rows->map(function ($n) use ($accent) {
            $style = $accent[$n->type] ?? ['bg' => '#F8FAFC', 'accent' => '#94A3B8'];
            return [
                'title'  => $n->title,
                'body'   => $n->body,
                'at'     => $n->created_at,   // raw timestamp; relative time localized client-side
                'bg'     => $style['bg'],
                'accent' => $style['accent'],
                'read'   => (bool) $n->is_read,
            ];
        });

        return response()->json([
            'items'  => $items,
            'unread' => $rows->where('is_read', 0)->count(),
        ]);
    }
}
