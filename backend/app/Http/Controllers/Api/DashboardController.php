<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Metrics;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $userId = (int) $request->query('user_id', 2);

        return response()->json([
            'stats'    => $this->stats(),
            'myTasks'  => $this->myTasks($userId),
            'activity' => $this->activity(),
            'health'   => $this->health(),
            'workload' => $this->workload($userId),
        ]);
    }

    private function stats(): array
    {
        $activeProjects = DB::table('projects')->where('status', 'active')->count();
        $newThisMonth = DB::table('projects')->where('created_at', '>=', now()->subDays(30))->count();

        $dueToday = DB::table('tasks')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->whereDate('tasks.due_date', now()->toDateString())
            ->where('task_statuses.category', '!=', 'done')
            ->count();

        $overdue = DB::table('tasks')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->whereDate('tasks.due_date', '<', now()->toDateString())
            ->where('task_statuses.category', '!=', 'done')
            ->count();

        $teamMembers = DB::table('users')->where('is_active', 1)->count();
        $online = DB::table('users')->where('last_login_at', '>=', now()->subMinutes(30))->count();

        // Active sprint progress = tasks past the backlog / total tasks in the sprint
        $sprint = DB::table('sprints')->where('status', 'active')->orderBy('end_date')->first();
        $sprintPct = 0;
        $sprintLabel = 'No active sprint';
        $daysLeft = 0;
        if ($sprint) {
            $total = DB::table('tasks')->where('sprint_id', $sprint->id)->count();
            $started = DB::table('tasks')
                ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
                ->where('tasks.sprint_id', $sprint->id)
                ->where('task_statuses.category', '!=', 'todo')
                ->count();
            $sprintPct = $total ? (int) round($started / $total * 100) : 0;
            $daysLeft = max(0, (int) ceil((strtotime($sprint->end_date) - time()) / 86400));
            $sprintLabel = "$sprint->name · $daysLeft days left";
        }

        return [
            'activeProjects' => ['value' => $activeProjects, 'newThisMonth' => $newThisMonth],
            'dueToday'       => ['value' => $dueToday, 'overdue' => $overdue],
            'teamMembers'    => ['value' => $teamMembers, 'online' => $online],
            'sprint'         => ['value' => $sprintPct, 'sprintName' => $sprint->name ?? null, 'daysLeft' => $daysLeft],
        ];
    }

    private function myTasks(int $userId): array
    {
        $rows = DB::table('tasks')
            ->join('task_assignees', 'task_assignees.task_id', '=', 'tasks.id')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->where('task_assignees.user_id', $userId)
            ->where('tasks.is_archived', 0)
            ->orderByRaw('tasks.due_date IS NULL, tasks.due_date ASC')
            ->limit(6)
            ->get(['tasks.id', 'tasks.title', 'tasks.due_date', 'tasks.priority', 'task_statuses.category']);

        $today = now()->toDateString();
        $items = $rows->map(function ($t) use ($today) {
            $done = $t->category === 'done';
            $urgent = !$done && in_array($t->priority, ['critical', 'high'], true)
                && $t->due_date && $t->due_date <= $today;
            return [
                'id'    => (int) $t->id,
                'title' => $t->title,
                'due'   => $t->due_date,        // raw ISO date (or null); localized client-side
                'done'  => $done,
                'urgent' => $urgent,
            ];
        })->values();

        return [
            'items'     => $items,
            'completed' => $items->where('done', true)->count(),
            'total'     => $items->count(),
        ];
    }

    private function activity(): array
    {
        $rows = DB::table('task_activity')
            ->join('users', 'task_activity.user_id', '=', 'users.id')
            ->join('tasks', 'task_activity.task_id', '=', 'tasks.id')
            ->orderByDesc('task_activity.created_at')
            ->limit(6)
            ->get([
                'task_activity.action', 'task_activity.new_value', 'task_activity.created_at',
                'users.id as uid', 'users.first_name', 'users.last_name',
                'tasks.title as task_title',
            ]);

        return $rows->map(function ($r) {
            // Normalize to a stable verb key the frontend localizes.
            $actionKey = match ($r->action) {
                'status_changed' => $r->new_value === 'Done' ? 'completed' : 'moved',
                'commented'      => 'commented',
                'assignee_added' => 'assignee_added',
                'created'        => 'created',
                default          => 'updated',
            };
            return [
                'initials' => Present::initials($r->first_name, $r->last_name),
                'color'    => Present::userColor((int) $r->uid),
                'name'     => trim("$r->first_name $r->last_name"),
                'action'   => $actionKey,
                'target'   => $r->task_title,
                'at'       => $r->created_at,   // raw timestamp; relative time localized client-side
            ];
        })->values()->all();
    }

    private function health(): array
    {
        $projects = DB::table('projects')
            ->whereIn('status', ['active', 'on_hold'])
            ->orderByRaw("FIELD(status,'active','on_hold')")
            ->limit(6)
            ->get();

        return $projects->map(function ($p) {
            $progress = Metrics::projectProgress((int) $p->id, (float) $p->budget, (float) $p->budget_spent);
            $band = Metrics::health($p->status, $progress);
            return [
                'name'       => $this->shortName($p->name),
                'pct'        => $progress,
                'statusKey'  => $band['statusKey'],
                'valueColor' => $band['valueColor'],
                'statusBg'   => $band['statusBg'],
                'from'       => $band['barFrom'],
                'to'         => $band['barTo'],
            ];
        })->values()->all();
    }

    private function shortName(string $name): string
    {
        return strlen($name) > 14 ? rtrim(substr($name, 0, 13)) . '…' : $name;
    }

    private function workload(int $currentUserId): array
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
            ->groupBy('users.id', 'users.first_name', 'users.last_name')
            ->select('users.id', 'users.first_name', 'users.last_name', DB::raw('COUNT(task_statuses.id) as active_tasks'))
            ->get();

        $max = max(1, (int) $rows->max('active_tasks'));

        $mapped = $rows->map(function ($r) use ($max, $currentUserId) {
            $count = (int) $r->active_tasks;
            $tag = $count >= 6 ? ['high', '#DC2626', '#FEF2F2']
                : ($count >= 4 ? ['med', '#D97706', '#FFFBEB']
                : ($count >= 1 ? ['ok', '#16A34A', '#F0FDF4'] : ['low', '#16A34A', '#F0FDF4']));
            return [
                'id'        => (int) $r->id,
                'initials'  => Present::initials($r->first_name, $r->last_name),
                'name'      => trim("$r->first_name $r->last_name"),
                'color'     => Present::userColor((int) $r->id),
                'tasks'     => $count,
                'pct'       => (int) round($count / $max * 100),
                'tagKey'    => $tag[0],
                'tagColor'  => $tag[1],
                'tagBg'     => $tag[2],
                'you'       => (int) $r->id === $currentUserId,
            ];
        });

        // Current user first-highlighted, then the busiest others.
        $you = $mapped->firstWhere('you', true);
        $others = $mapped->where('you', false)->sortByDesc('tasks')->take(4)->values();
        $result = $others->all();
        if ($you) {
            $result[] = $you;
        }

        return $result;
    }
}
