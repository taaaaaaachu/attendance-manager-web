import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface PageHeaderProps {
  title: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  /** 右端に並べる操作(ボタンやリンク) */
  children: ReactNode;
}

/**
 * 通常画面と管理画面で共通のヘッダー。
 * スマホ幅ではタイトル・期間・操作を縦に積んで中央寄せにし、820px 以上で1行3カラムにする
 * (中間幅で一部だけ折り返すと重心がずれて見えるため)。
 */
export function PageHeader({ title, onPrevMonth, onNextMonth, onToday, children }: PageHeaderProps) {
  return (
    <header className="border-b bg-background">
      {/* 余白は本文(main)と同じく最大幅の内側に取り、タイトルと本文の左端をそろえる */}
      <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-2.5 p-3 min-[820px]:flex-row sm:px-5 xl:max-w-[1400px] xl:px-8 xl:py-4">
        <h1 className="text-center text-base font-semibold whitespace-nowrap min-[820px]:flex-1 min-[820px]:text-left xl:text-xl">
          {title}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onPrevMonth}>
            ← 前期間
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onToday}>
            今日
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onNextMonth}>
            翌期間 →
          </Button>
        </div>
        <div className="flex flex-wrap justify-center gap-2 min-[820px]:flex-1 min-[820px]:justify-end">{children}</div>
      </div>
    </header>
  );
}

interface Props {
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onOpenSchedule: () => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  isAdmin?: boolean;
  /** 未承認の連携申請があるとき、設定ボタンにバッジを表示する */
  settingsBadge?: boolean;
}

export function Header({
  onPrevMonth,
  onNextMonth,
  onToday,
  onOpenSchedule,
  onOpenExport,
  onOpenSettings,
  isAdmin = false,
  settingsBadge = false,
}: Props) {
  return (
    <PageHeader title="出社・在宅管理" onPrevMonth={onPrevMonth} onNextMonth={onNextMonth} onToday={onToday}>
      <Button type="button" variant="outline" size="sm" onClick={onOpenSchedule}>
        自動スケジュール
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={onOpenExport}>
        エクスポート
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={onOpenSettings}>
        設定
        {settingsBadge && <span role="img" aria-label="連携申請あり" className="size-2 rounded-full bg-destructive" />}
      </Button>
      {isAdmin && (
        <Button asChild variant="outline" size="sm">
          <a href="/admin">管理画面</a>
        </Button>
      )}
    </PageHeader>
  );
}
