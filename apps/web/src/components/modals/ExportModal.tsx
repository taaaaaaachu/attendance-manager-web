import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { exportRecords } from "../../api/exportData";
import { DATE_INPUT_CLASS } from "./Section";

interface Props {
  defaultStart: string;
  defaultEnd: string;
  onClose: () => void;
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportModal({ defaultStart, defaultEnd, onClose }: Props) {
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(defaultEnd);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportRecords({ start, end });
      downloadJson(`attendance_${start}_${end}.json`, data);
      onClose();
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {/* 開いた瞬間にスマホのキーボードや日付ピッカーが出ないよう、入力欄へ自動でフォーカスしない */}
      <DialogContent aria-describedby={undefined} onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>JSONエクスポート</DialogTitle>
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="export-start">開始日</Label>
          <Input
            id="export-start"
            type="date"
            className={DATE_INPUT_CLASS}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="export-end">終了日</Label>
          <Input
            id="export-end"
            type="date"
            className={DATE_INPUT_CLASS}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            キャンセル
          </Button>
          <Button type="button" disabled={exporting} onClick={handleExport}>
            {exporting ? "エクスポート中..." : "エクスポート"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
