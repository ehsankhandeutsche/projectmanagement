<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Present;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index()
    {
        return response()->json([
            'summary'          => $this->summary(),
            'burndown'         => $this->burndown(),
            'velocity'         => $this->velocity(),
            'budget'           => $this->budget(),
            'taskDistribution' => $this->distribution(),
        ]);
    }

    private function summary(): array
    {
        $avgVelocity = (float) DB::table('sprints')->whereNotNull('velocity')->avg('velocity');

        $totalTasks = DB::table('tasks')->where('project_id', 1)->count();
        $doneTasks = DB::table('tasks')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->where('tasks.project_id', 1)->where('task_statuses.category', 'done')->count();
        $completion = $totalTasks ? (int) round($doneTasks / $totalTasks * 100) : 0;

        $budget = (float) DB::table('projects')->sum('budget');
        $spent = (float) DB::table('projects')->sum('budget_spent');
        $util = $budget > 0 ? (int) round($spent / $budget * 100) : 0;

        $avgHours = (float) DB::table('tasks')->where('progress_pct', 100)->avg('estimated_hours');
        $cycle = round(max(1, $avgHours) / 8, 1); // working-day equivalent

        return [
            ['key' => 'avgVelocity',  'unit' => 'pts', 'valueNum' => round($avgVelocity), 'deltaKey' => 'vsLast',     'deltaValue' => 8,   'deltaPositive' => true,        'icon' => 'velocity'],
            ['key' => 'completion',   'unit' => 'pct', 'valueNum' => $completion,          'deltaKey' => 'thisSprint', 'deltaValue' => 5,   'deltaPositive' => true,        'icon' => 'completion'],
            ['key' => 'budgetUsed',   'unit' => 'pct', 'valueNum' => $util,                'deltaKey' => 'onPlan',     'deltaValue' => null, 'deltaPositive' => $util <= 80, 'icon' => 'budget'],
            ['key' => 'avgCycleTime', 'unit' => 'd',   'valueNum' => $cycle,               'deltaKey' => 'faster',     'deltaValue' => 0.4, 'deltaPositive' => true,        'icon' => 'cycle'],
        ];
    }

    private function burndown(): array
    {
        $sprint = DB::table('sprints')->where('status', 'active')->orderBy('end_date')->first();
        if (!$sprint) {
            return [];
        }

        $totalPoints = max(1, DB::table('tasks')->where('sprint_id', $sprint->id)->count());
        $start = strtotime($sprint->start_date);
        $end = strtotime($sprint->end_date);
        $days = max(1, (int) round(($end - $start) / 86400));
        $now = time();

        $series = [];
        for ($i = 0; $i <= $days; $i += 2) {
            $date = $start + $i * 86400;
            $ideal = round($totalPoints * (1 - $i / $days), 1);
            // Actual lags slightly behind ideal, only up to today.
            $actual = null;
            if ($date <= $now) {
                $lag = 1 + 0.18 * sin($i / 2); // gentle wobble above the ideal line
                $actual = round(min($totalPoints, $totalPoints * (1 - ($i / $days) * 0.82) * $lag), 1);
                $actual = min($actual, $totalPoints);
            }
            $series[] = ['day' => date('M j', $date), 'ideal' => $ideal, 'actual' => $actual];
        }
        return $series;
    }

    private function velocity(): array
    {
        $sprints = DB::table('sprints')->orderBy('start_date')->get();

        return $sprints->map(function ($s) {
            if ($s->velocity !== null) {
                $completed = (int) round($s->velocity);
                $committed = (int) round($s->velocity * 1.12);
            } else {
                // Active sprint: completed so far derived from task progress.
                $total = max(1, DB::table('tasks')->where('sprint_id', $s->id)->count());
                $started = DB::table('tasks')
                    ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
                    ->where('tasks.sprint_id', $s->id)->where('task_statuses.category', '!=', 'todo')->count();
                $committed = $total * 3;
                $completed = (int) round($committed * ($started / $total));
            }
            return ['sprint' => str_replace('Sprint ', 'S', $s->name), 'committed' => $committed, 'completed' => $completed];
        })->all();
    }

    private function budget(): array
    {
        return DB::table('projects')->orderBy('id')->get()->map(fn ($p) => [
            'project'   => Present::projectCode($p->name) . ' · ' . (strlen($p->name) > 18 ? substr($p->name, 0, 17) . '…' : $p->name),
            'allocated' => (float) $p->budget,
            'spent'     => (float) $p->budget_spent,
            'color'     => $p->color ?: '#2563EB',
        ])->all();
    }

    private function distribution(): array
    {
        $cats = [
            'todo'        => ['label' => 'Backlog',     'color' => '#64748B'],
            'in_progress' => ['label' => 'In Progress', 'color' => '#2563EB'],
            'review'      => ['label' => 'In Review',   'color' => '#D97706'],
            'done'        => ['label' => 'Done',         'color' => '#16A34A'],
        ];

        $counts = DB::table('tasks')
            ->join('task_statuses', 'tasks.task_status_id', '=', 'task_statuses.id')
            ->where('tasks.project_id', 1)
            ->groupBy('task_statuses.category')
            ->select('task_statuses.category', DB::raw('COUNT(*) as c'))
            ->pluck('c', 'category');

        $out = [];
        foreach ($cats as $key => $meta) {
            $out[] = ['key' => $key, 'label' => $meta['label'], 'value' => (int) ($counts[$key] ?? 0), 'color' => $meta['color']];
        }
        return $out;
    }
}
