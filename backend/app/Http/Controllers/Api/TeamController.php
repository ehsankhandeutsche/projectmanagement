<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Present;
use Illuminate\Support\Facades\DB;

class TeamController extends Controller
{
    public function index()
    {
        $rows = DB::table('users')
            ->leftJoin('task_assignees', 'task_assignees.user_id', '=', 'users.id')
            ->leftJoin('tasks', function ($j) {
                $j->on('tasks.id', '=', 'task_assignees.task_id')->where('tasks.is_archived', '=', 0);
            })
            ->leftJoin('task_statuses', function ($j) {
                $j->on('task_statuses.id', '=', 'tasks.task_status_id')->where('task_statuses.category', '!=', 'done');
            })
            ->where('users.is_active', 1)
            ->groupBy(
                'users.id', 'users.first_name', 'users.last_name', 'users.email',
                'users.job_title', 'users.department', 'users.role', 'users.last_login_at'
            )
            ->select(
                'users.id', 'users.first_name', 'users.last_name', 'users.email',
                'users.job_title', 'users.department', 'users.role', 'users.last_login_at',
                DB::raw('COUNT(task_statuses.id) as active_tasks')
            )
            ->get();

        $max = max(1, (int) $rows->max('active_tasks'));

        $onLeaveIds = DB::table('user_availability')
            ->whereDate('date', now()->toDateString())
            ->whereIn('type', ['leave', 'holiday', 'unavailable'])
            ->pluck('user_id')->all();

        $members = $rows->map(function ($u) use ($max, $onLeaveIds) {
            $role = Present::ROLE_META[$u->role] ?? Present::ROLE_META['team_member'];
            $count = (int) $u->active_tasks;
            $status = $this->status($u->last_login_at, in_array($u->id, $onLeaveIds, true));
            return [
                'id'         => (int) $u->id,
                'initials'   => Present::initials($u->first_name, $u->last_name),
                'name'       => trim("$u->first_name $u->last_name"),
                'color'      => Present::userColor((int) $u->id),
                'role'       => $role['label'],
                'roleKey'    => $u->role,
                'jobTitle'   => $u->job_title ?: $role['label'],
                'department' => $u->department ?: 'General',
                'email'      => $u->email,
                'status'     => $status,
                'activeTasks' => $count,
                'capacityPct' => (int) round($count / $max * 100),
                'team'       => $u->department ?: 'Core Team',
            ];
        })->values();

        return response()->json([
            'summary' => [
                'totalMembers' => $members->count(),
                'online'       => $members->where('status', 'online')->count(),
                'onLeave'      => count($onLeaveIds),
                'teams'        => $rows->pluck('department')->filter()->unique()->count(),
            ],
            'members' => $members,
        ]);
    }

    private function status(?string $lastLogin, bool $onLeave): string
    {
        if ($onLeave) {
            return 'offline';
        }
        if (!$lastLogin) {
            return 'offline';
        }
        $diff = time() - strtotime($lastLogin);
        if ($diff <= 900) {
            return 'online';
        }
        if ($diff <= 7200) {
            return 'away';
        }
        return 'offline';
    }
}
