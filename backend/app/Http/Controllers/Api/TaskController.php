<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    private const COLUMNS = [
        'todo'        => ['title' => 'Backlog',     'tagBg' => '#F1F5F9', 'tagColor' => '#64748B'],
        'in_progress' => ['title' => 'In Progress', 'tagBg' => '#EFF6FF', 'tagColor' => '#2563EB'],
        'review'      => ['title' => 'In Review',   'tagBg' => '#FFFBEB', 'tagColor' => '#D97706'],
        'done'        => ['title' => 'Done',         'tagBg' => '#F0FDF4', 'tagColor' => '#16A34A'],
    ];

    /** GET /api/tasks?project_id=1 — Kanban board grouped by status category. */
    public function board(Request $request)
    {
        $projectId = (int) $request->query('project_id', 1);

        $rows = DB::table('tasks')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->leftJoin('task_assignees', 'task_assignees.task_id', '=', 'tasks.id')
            ->leftJoin('users', 'task_assignees.user_id', '=', 'users.id')
            ->where('tasks.project_id', $projectId)
            ->where('tasks.is_archived', 0)
            ->orderBy('tasks.sort_order')
            ->get([
                'tasks.id', 'tasks.title', 'tasks.priority', 'tasks.due_date',
                'task_statuses.category',
                'users.id as uid', 'users.first_name', 'users.last_name',
            ]);

        $columns = [];
        foreach (self::COLUMNS as $cat => $meta) {
            $columns[$cat] = ['key' => $cat, 'title' => $meta['title'], 'tasks' => []];
        }

        foreach ($rows as $t) {
            $p = Present::priority($t->priority);
            $tag = DB::table('task_label_map')
                ->join('task_labels', 'task_label_map.label_id', '=', 'task_labels.id')
                ->where('task_label_map.task_id', $t->id)
                ->value('task_labels.name');

            $columns[$t->category]['tasks'][] = [
                'id'       => (int) $t->id,
                'title'    => $t->title,
                'priority' => $p['label'],
                'pColor'   => $p['color'],
                'pBg'      => $p['bg'],
                'assignee' => $t->first_name ? Present::initials($t->first_name, $t->last_name) : '—',
                'aColor'   => $t->uid ? Present::userColor((int) $t->uid) : '#94A3B8',
                'due'      => $t->due_date,   // raw ISO; formatted client-side per locale
                'tag'      => $tag ?: 'Task',
            ];
        }

        return response()->json([
            'columns' => array_values($columns),
            'total'   => $rows->count(),
        ]);
    }

    /** PATCH /api/tasks/{id}/move {category} — move a card to another column. */
    public function move(Request $request, int $id)
    {
        $data = $request->validate([
            'category' => 'required|in:todo,in_progress,review,done',
        ]);

        $task = DB::table('tasks')->where('id', $id)->first();
        if (!$task) {
            return response()->json(['message' => 'Task not found.'], 404);
        }

        $statusId = DB::table('task_statuses')
            ->where('project_id', $task->project_id)
            ->where('category', $data['category'])
            ->value('id');

        if (!$statusId) {
            return response()->json(['message' => 'No matching column for this project.'], 422);
        }

        $old = DB::table('task_statuses')->where('id', $task->task_status_id)->value('name');
        $new = DB::table('task_statuses')->where('id', $statusId)->value('name');

        DB::table('tasks')->where('id', $id)->update([
            'task_status_id' => $statusId,
            'progress_pct'   => $data['category'] === 'done' ? 100 : $task->progress_pct,
            'updated_at'     => now(),
        ]);

        DB::table('task_activity')->insert([
            'task_id'    => $id,
            'user_id'    => (int) $request->query('user_id', 2),
            'action'     => 'status_changed',
            'old_value'  => $old,
            'new_value'  => $new,
            'created_at' => now(),
        ]);

        return response()->json(['ok' => true]);
    }

    /** PATCH /api/tasks/{id}/toggle — flip a personal task between done and backlog. */
    public function toggle(int $id)
    {
        $task = DB::table('tasks')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->where('tasks.id', $id)
            ->first(['tasks.id', 'tasks.project_id', 'task_statuses.category']);

        if (!$task) {
            return response()->json(['message' => 'Task not found.'], 404);
        }

        $target = $task->category === 'done' ? 'todo' : 'done';
        $statusId = DB::table('task_statuses')
            ->where('project_id', $task->project_id)
            ->where('category', $target)
            ->value('id');

        DB::table('tasks')->where('id', $id)->update([
            'task_status_id' => $statusId,
            'progress_pct'   => $target === 'done' ? 100 : 0,
            'updated_at'     => now(),
        ]);

        return response()->json(['done' => $target === 'done']);
    }
}
