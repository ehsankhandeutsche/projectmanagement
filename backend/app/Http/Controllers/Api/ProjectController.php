<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Metrics;
use App\Support\Present;
use Illuminate\Support\Facades\DB;

class ProjectController extends Controller
{
    public function index()
    {
        $projects = DB::table('projects')->orderBy('id')->get();

        $data = $projects->map(function ($p) {
            $progress = Metrics::projectProgress((int) $p->id, (float) $p->budget, (float) $p->budget_spent);
            $band = Metrics::health($p->status, $progress);

            $owner = DB::table('users')->where('id', $p->owner_id)->first();
            $pmName = $owner ? trim("$owner->first_name $owner->last_name") : '—';

            $budget = (float) $p->budget;
            $spent = (float) $p->budget_spent;
            $remaining = max(0, $budget - $spent);
            $budgetPct = $budget > 0 ? (int) round($spent / $budget * 100) : 0;

            return [
                'id'       => (int) $p->id,
                'code'     => Present::projectCode($p->name),
                'color'    => $p->color ?: '#1B2D4F',
                'name'     => $p->name,
                'sub'      => trim(($p->category ? $p->category . ' · ' : '') . "PM: $pmName"),
                'status'      => $band['status'],
                'statusBg'    => $band['statusBg'],
                'statusColor' => $band['valueColor'],
                'progress'      => $progress,
                'progressColor' => $band['valueColor'],
                'barFrom'       => $band['barFrom'],
                'barTo'         => $band['barTo'],
                'budget' => [
                    'used'  => '$' . number_format($spent),
                    'total' => '$' . number_format($budget),
                    'pct'   => $budgetPct,
                    'note'  => "$budgetPct% used · $" . number_format($remaining) . ' remaining',
                    'due'   => $p->end_date ? date('M j, Y', strtotime($p->end_date)) : 'TBD',
                ],
                'milestones' => $this->milestones((int) $p->id),
                'team'       => $this->team((int) $p->id),
                'note'       => $this->note($p->status, $band['status']),
                'faded'      => $p->status === 'on_hold',
            ];
        });

        return response()->json(['projects' => $data]);
    }

    private function milestones(int $projectId): array
    {
        $rows = DB::table('milestones')->where('project_id', $projectId)
            ->orderBy('due_date')->get(['name', 'status', 'due_date']);

        $activeAssigned = false;
        return $rows->map(function ($m) use (&$activeAssigned) {
            $state = 'todo';
            if ($m->status === 'achieved') {
                $state = 'done';
            } elseif ($m->status === 'pending' && !$activeAssigned) {
                $state = 'active';
                $activeAssigned = true;
            }
            return ['label' => $m->name, 'state' => $state];
        })->all();
    }

    private function team(int $projectId): array
    {
        $rows = DB::table('project_members')
            ->join('users', 'project_members.user_id', '=', 'users.id')
            ->where('project_members.project_id', $projectId)
            ->orderByRaw("FIELD(project_members.role,'project_manager','team_member','guest')")
            ->limit(5)
            ->get(['users.id', 'users.first_name', 'users.last_name', 'users.job_title', 'project_members.role']);

        return $rows->map(fn ($u) => [
            'initials' => Present::initials($u->first_name, $u->last_name),
            'color'    => Present::userColor((int) $u->id),
            'name'     => trim("$u->first_name $u->last_name"),
            'role'     => $u->role === 'project_manager' ? 'Lead' : ($u->job_title ?: 'Member'),
        ])->all();
    }

    private function note(string $status, string $band): ?array
    {
        if ($status === 'on_hold') {
            return ['text' => 'Paused — awaiting client sign-off to resume', 'bg' => '#F8FAFC', 'color' => '#64748B'];
        }
        if ($band === 'At Risk' || $band === 'Critical') {
            return ['text' => 'Deadline risk — review schedule', 'bg' => '#FEF3C7', 'color' => '#D97706'];
        }
        return null;
    }
}
