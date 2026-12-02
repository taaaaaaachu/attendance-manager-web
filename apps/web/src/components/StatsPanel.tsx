import type { AttendanceStats } from "@attendance/shared";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  stats: AttendanceStats | null;
}

export function StatsPanel({ stats }: Props) {
  return (
    <Card className="w-full sm:w-auto sm:min-w-56 xl:min-w-80">
      <CardContent className="xl:px-7 xl:py-2">
        {stats ? (
          <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-1.5 xl:text-base">
            <dt className="text-muted-foreground">出社率</dt>
            <dd className="text-right font-semibold tabular-nums">{(stats.officeRate * 100).toFixed(1)}%</dd>
            <dt className="text-muted-foreground">出社日数</dt>
            <dd className="text-right font-semibold tabular-nums">{stats.officeDays}日</dd>
            <dt className="text-muted-foreground">在宅日数</dt>
            <dd className="text-right font-semibold tabular-nums">{stats.remoteDays}日</dd>
            <dt className="text-muted-foreground">必要出社日数</dt>
            <dd className="text-right font-semibold tabular-nums">{stats.requiredOfficeDays}日</dd>
          </dl>
        ) : (
          <p className="text-muted-foreground">読み込み中...</p>
        )}
      </CardContent>
    </Card>
  );
}
