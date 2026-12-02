import type { AdminUserSummary, ClosingDayShift, Period } from "@attendance/shared";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const CLOSING_DAY_SHIFT_LABEL: Record<ClosingDayShift, string> = {
  none: "そのまま",
  previous: "前倒し",
  next: "後ろ倒し",
};

function closingDayLabel(closingDay: number): string {
  return closingDay === 0 ? "月末" : `${closingDay}日`;
}

/** "2026-07-15" → "2026/07/15"。集計期間はユーザー間で年跨ぎもあるため両端に年を出す */
function formatPeriodDate(dateStr: string): string {
  return dateStr.replace(/-/g, "/");
}

function periodLabel(period: Period): string {
  return `${formatPeriodDate(period.startDate)} 〜 ${formatPeriodDate(period.endDate)}`;
}

interface Props {
  users: AdminUserSummary[];
  onSelectUser: (userId: string) => void;
}

export function AdminUserTable({ users, onSelectUser }: Props) {
  if (users.length === 0) {
    return <p className="text-sm text-muted-foreground">該当するユーザーがいません。</p>;
  }

  return (
    <Card className="w-full py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ユーザー</TableHead>
            <TableHead>締め日</TableHead>
            <TableHead>集計期間</TableHead>
            <TableHead>出社率</TableHead>
            <TableHead>出社日数</TableHead>
            <TableHead>在宅日数</TableHead>
            <TableHead>目標出社率</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.userId} onClick={() => onSelectUser(u.userId)} className="cursor-pointer">
              <TableCell>{u.userId}</TableCell>
              <TableCell>
                {closingDayLabel(u.closingDay)}({CLOSING_DAY_SHIFT_LABEL[u.closingDayShift]})
              </TableCell>
              <TableCell className="tabular-nums">{periodLabel(u.period)}</TableCell>
              <TableCell className="tabular-nums">{(u.stats.officeRate * 100).toFixed(1)}%</TableCell>
              <TableCell className="tabular-nums">{u.stats.officeDays}日</TableCell>
              <TableCell className="tabular-nums">{u.stats.remoteDays}日</TableCell>
              <TableCell className="tabular-nums">{u.targetOfficeRate}%</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
