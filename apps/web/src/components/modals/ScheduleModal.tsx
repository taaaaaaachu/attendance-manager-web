import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface Props {
  onClose: () => void;
  onApply: (remoteWeekdays: number[], force: boolean) => Promise<{ applied: boolean; warning: boolean }>;
}

const WEEKDAYS = [
  { value: 1, label: "月" },
  { value: 2, label: "火" },
  { value: 3, label: "水" },
  { value: 4, label: "木" },
  { value: 5, label: "金" },
];

export function ScheduleModal({ onClose, onApply }: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [warning, setWarning] = useState(false);

  const toggle = (value: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  };

  const handleApply = async (force: boolean) => {
    setSubmitting(true);
    try {
      const result = await onApply(Array.from(selected), force);
      if (result.warning && !force) {
        setWarning(true);
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>定期在宅日の設定</DialogTitle>
          <DialogDescription>在宅にする曜日を選択してください</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((w) => (
            <Label key={w.value} className="rounded-lg border px-2.5 py-1.5">
              <Checkbox checked={selected.has(w.value)} onCheckedChange={() => toggle(w.value)} />
              {w.label}
            </Label>
          ))}
        </div>
        {warning && (
          <p className="text-sm text-destructive">この設定を適用すると目標出社率を下回ります。それでも適用しますか?</p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            キャンセル
          </Button>
          {warning ? (
            <Button type="button" variant="destructive" disabled={submitting} onClick={() => handleApply(true)}>
              強制適用
            </Button>
          ) : (
            <Button type="button" disabled={submitting} onClick={() => handleApply(false)}>
              適用
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
