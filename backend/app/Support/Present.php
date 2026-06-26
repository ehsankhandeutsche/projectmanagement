<?php

namespace App\Support;

/**
 * Presentation helpers: turns raw DB rows into the shapes the
 * ProjectHub frontend expects (avatar colours, initials, role badges,
 * priority palette, project codes, relative time).
 */
class Present
{
    /** Deterministic avatar colour per user id (matches the original mockup). */
    public const USER_COLORS = [
        1 => '#7C3AED', 2 => '#1B5E88', 3 => '#166534', 4 => '#6366F1', 5 => '#10B981',
        6 => '#F59E0B', 7 => '#EF4444', 8 => '#EC4899', 9 => '#0EA5E9',
    ];

    public const ROLE_META = [
        'super_admin'     => ['label' => 'Super Admin',     'badge' => 'SA', 'color' => '#7C3AED'],
        'org_admin'       => ['label' => 'Org Admin',       'badge' => 'OA', 'color' => '#0EA5E9'],
        'project_manager' => ['label' => 'Project Manager', 'badge' => 'PM', 'color' => '#1B5E88'],
        'team_member'     => ['label' => 'Team Member',     'badge' => 'TM', 'color' => '#166534'],
        'guest'           => ['label' => 'Guest',           'badge' => 'G',  'color' => '#64748B'],
    ];

    public const PRIORITY = [
        'critical' => ['label' => 'Critical', 'color' => '#DC2626', 'bg' => '#FEF2F2'],
        'high'     => ['label' => 'High',     'color' => '#EA580C', 'bg' => '#FFF7ED'],
        'medium'   => ['label' => 'Medium',   'color' => '#CA8A04', 'bg' => '#FEFCE8'],
        'low'      => ['label' => 'Low',      'color' => '#16A34A', 'bg' => '#F0FDF4'],
    ];

    public static function initials(string $first, string $last): string
    {
        return strtoupper(mb_substr($first, 0, 1) . mb_substr($last, 0, 1));
    }

    public static function userColor(int $id): string
    {
        return self::USER_COLORS[$id] ?? '#64748B';
    }

    /** Full presentational user object used by the topbar / sign-in. */
    public static function user(object $u): array
    {
        $role = self::ROLE_META[$u->role] ?? self::ROLE_META['team_member'];

        return [
            'id'         => (int) $u->id,
            'name'       => trim("$u->first_name $u->last_name"),
            'firstName'  => $u->first_name,
            'email'      => $u->email,
            'initials'   => self::initials($u->first_name, $u->last_name),
            'color'      => self::userColor((int) $u->id),
            'role'       => $u->role,
            'roleLabel'  => $role['label'],
            'roleBadge'  => $role['badge'],
            'roleColor'  => $role['color'],
            'jobTitle'   => $u->job_title,
            'department' => $u->department,
        ];
    }

    public static function priority(string $p): array
    {
        return self::PRIORITY[$p] ?? self::PRIORITY['medium'];
    }

    /** Short uppercase code from a project name, e.g. "Client Portal Redesign" -> "CPR". */
    public static function projectCode(string $name): string
    {
        $stop = ['the', 'a', 'an', 'of', 'and', '-', '–', 'phase', '1', '2'];
        $letters = '';
        foreach (preg_split('/[\s\-–]+/', $name) as $word) {
            $w = strtolower(trim($word));
            if ($w === '' || in_array($w, $stop, true)) {
                continue;
            }
            $letters .= strtoupper(mb_substr($word, 0, 1));
            if (strlen($letters) >= 3) {
                break;
            }
        }
        return $letters !== '' ? substr($letters, 0, 3) : strtoupper(substr($name, 0, 3));
    }

    /** "2 minutes ago" style relative time from a datetime string. */
    public static function ago(?string $datetime): string
    {
        if (!$datetime) {
            return '';
        }
        $diff = time() - strtotime($datetime);
        if ($diff < 60) {
            return 'just now';
        }
        $units = [3600 => 'hour', 60 => 'minute', 86400 => 'day'];
        if ($diff < 3600) {
            $n = floor($diff / 60);
            return $n . ' minute' . ($n == 1 ? '' : 's') . ' ago';
        }
        if ($diff < 86400) {
            $n = floor($diff / 3600);
            return $n . ' hour' . ($n == 1 ? '' : 's') . ' ago';
        }
        $n = floor($diff / 86400);
        return $n . ' day' . ($n == 1 ? '' : 's') . ' ago';
    }

    /** "Jun 28" style short date. */
    public static function shortDate(?string $date): string
    {
        return $date ? date('M j', strtotime($date)) : '';
    }
}
