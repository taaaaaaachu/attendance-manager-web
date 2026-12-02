import type { AdminUserDetail } from "@attendance/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarPanel } from "../CalendarPanel";
import { StatsPanel } from "../StatsPanel";

interface Props {
  detail: AdminUserDetail | null;
  holidays: ReadonlySet<string>;
  onClose: () => void;
  onDelete: (userId: string) => Promise<void>;
}

const noop = () => {};

/** 管理者によるユーザー別ドリルダウン。読み取り専用でカレンダーと統計を表示する */
export function AdminUserDetailPanel({ detail, holidays, onClose, onDelete }: Props) {
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const canDelete = detail !== null && deleteConfirmation === detail.userId && !deleting;

  const handleDelete = async () => {
    if (!detail || !canDelete) return;
    setDeleting(true);
    try {
      await onDelete(detail.userId);
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
      setDeleteConfirmation("");
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between gap-3">
        <h2 className="text-base font-semibold break-all">{detail ? detail.userId : "読み込み中..."}</h2>
        <Button type="button" variant="outline" onClick={onClose}>
          閉じる
        </Button>
      </div>
      {detail && (
        <>
          <StatsPanel stats={detail.stats} />
          <CalendarPanel
            period={detail.period}
            records={new Map(detail.records.map((r) => [r.date, r]))}
            holidays={holidays}
            companyHolidays={new Set(detail.companyHolidays)}
            companyWorkingDays={new Set(detail.companyWorkingDays)}
            onDayClick={noop}
            onDayContextMenu={noop}
            readOnly
          />
          <section className="mt-2 flex w-full flex-col items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <h3 className="text-sm font-semibold text-destructive">危険な操作</h3>
            <p className="text-sm">
              このユーザーの勤怠・設定・連携データを完全に削除します。続行するには
              <strong className="mx-1 break-all">{detail.userId}</strong> を入力してください。
            </p>
            <Button type="button" variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
              このユーザーを削除
            </Button>
          </section>
        </>
      )}

      {detail && (
        <Dialog open={deleteDialogOpen} onOpenChange={(open) => !open && !deleting && setDeleteDialogOpen(false)}>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>ユーザーを完全に削除しますか？</DialogTitle>
              <DialogDescription>
                <strong className="break-all text-foreground">{detail.userId}</strong>{" "}
                の勤怠・設定・連携データを削除します。この操作は元に戻せません。
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor="admin-delete-user-confirmation">確認のためユーザーIDを入力</Label>
              <Input
                id="admin-delete-user-confirmation"
                type="text"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                autoComplete="off"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
                キャンセル
              </Button>
              <Button type="button" variant="destructive" disabled={!canDelete} onClick={handleDelete}>
                {deleting ? "削除中..." : "完全に削除する"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
