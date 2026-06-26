<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/** Derived project metrics: completion progress and a colour-coded health band. */
class Metrics
{
    /**
     * Project completion %: average task progress when tasks exist,
     * otherwise achieved-milestone ratio, otherwise budget utilisation.
     */
    public static function projectProgress(int $projectId, ?float $budget = null, ?float $spent = null): int
    {
        $taskAvg = DB::table('tasks')
            ->where('project_id', $projectId)
            ->where('is_archived', 0)
            ->avg('progress_pct');

        if ($taskAvg !== null && DB::table('tasks')->where('project_id', $projectId)->where('is_archived', 0)->exists()) {
            return (int) round($taskAvg);
        }

        $total = DB::table('milestones')->where('project_id', $projectId)->count();
        if ($total > 0) {
            $achieved = DB::table('milestones')->where('project_id', $projectId)->where('status', 'achieved')->count();
            return (int) round($achieved / $total * 100);
        }

        if ($budget && $budget > 0) {
            return (int) round(($spent ?? 0) / $budget * 100);
        }

        return 0;
    }

    /** Colour-coded health band from project status + progress. */
    public static function health(string $status, int $progress): array
    {
        if ($status === 'on_hold') {
            return self::band('on_hold', 'On Hold', '#64748B', '#F8FAFC', '#94A3B8', '#CBD5E1');
        }
        if ($status === 'completed') {
            return self::band('completed', 'Completed', '#16A34A', '#F0FDF4', '#22C55E', '#4ADE80');
        }
        if ($progress >= 70) {
            return self::band('on_track', 'On Track', '#16A34A', '#F0FDF4', '#22C55E', '#4ADE80');
        }
        if ($progress >= 40) {
            return self::band('at_risk', 'At Risk', '#D97706', '#FFFBEB', '#F59E0B', '#FCD34D');
        }
        return self::band('critical', 'Critical', '#DC2626', '#FEF2F2', '#EF4444', '#F87171');
    }

    private static function band(string $key, string $label, string $valueColor, string $statusBg, string $from, string $to): array
    {
        return [
            'statusKey'   => $key,
            'status'      => $label,
            'valueColor'  => $valueColor,
            'statusBg'    => $statusBg,
            'barFrom'     => $from,
            'barTo'       => $to,
        ];
    }
}
