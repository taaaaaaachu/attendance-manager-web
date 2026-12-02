import type { UserSettings } from "@attendance/shared";
import { isBaseHoliday } from "@attendance/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import type { CurrentUser } from "../../api/auth";
import { AccountLinkSection } from "./AccountLinkSection";
import { AgentConnectionSection } from "./AgentConnectionSection";
import { AlertDialog } from "./AlertDialog";
import { ConfirmDialog } from "./ConfirmDialog";
import { DATE_INPUT_CLASS, ItemList, ItemRow, Section } from "./Section";

interface Props {
  user: CurrentUser;
  settings: UserSettings;
  holidays: ReadonlySet<string>;
  companyHolidays: string[];
  companyWorkingDays: string[];
  onClose: () => void;
  onLogout: () => void;
  onSaveSettings: (settings: UserSettings) => Promise<void>;
  onAddCompanyHoliday: (date: string) => Promise<void>;
  onRemoveCompanyHoliday: (date: string) => Promise<void>;
  onAddCompanyWorkingDay: (date: string) => Promise<void>;
  onRemoveCompanyWorkingDay: (date: string) => Promise<void>;
  onFetchHolidays: () => Promise<void>;
  onResetPeriod: () => Promise<void>;
  onResetAll: () => Promise<void>;
  /** アカウント連携が変化したとき、カレンダー全体を再読み込みするための通知 */
  onLinkChanged: () => void | Promise<void>;
}

export function SettingsModal(props: Props) {
  const [targetOfficeRate, setTargetOfficeRate] = useState(props.settings.targetOfficeRate);
  const [closingDay, setClosingDay] = useState(props.settings.closingDay);
  const [closingDayShift, setClosingDayShift] = useState(props.settings.closingDayShift);
  const [mandatoryDaysText, setMandatoryDaysText] = useState(
    props.settings.mandatoryOfficeDayRules.join(", "),
  );
  const [autoFetchHolidays, setAutoFetchHolidays] = useState(props.settings.autoFetchHolidays);
  const [newHoliday, setNewHoliday] = useState("");
  const [newWorkingDay, setNewWorkingDay] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingReset, setPendingReset] = useState<"period" | "all" | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  const handleSave = async () => {
    const mandatoryOfficeDayRules = mandatoryDaysText
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 31);

    setSaving(true);
    try {
      await props.onSaveSettings({
        targetOfficeRate,
        closingDay,
        closingDayShift,
        mandatoryOfficeDayRules,
        autoFetchHolidays,
      });
      props.onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      {/* 開いた瞬間にスマホのキーボードが出ないよう、入力欄へ自動でフォーカスしない */}
      <DialogContent
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>設定</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-5">
          <Section title="ログイン中のID">
            <p className="text-sm break-all text-muted-foreground">{props.user.userId}</p>
          </Section>
          <AccountLinkSection onChanged={props.onLinkChanged} />
          <AgentConnectionSection />
          <Separator />
          <div className="grid gap-1.5">
            <Label htmlFor="settings-target-rate">目標出社率(%)</Label>
            <Input
              id="settings-target-rate"
              type="number"
              min={0}
              max={100}
              value={targetOfficeRate}
              onChange={(e) => setTargetOfficeRate(Number(e.target.value))}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="settings-closing-day">締め日(0=月末)</Label>
            <Input
              id="settings-closing-day"
              type="number"
              min={0}
              max={31}
              value={closingDay}
              onChange={(e) => setClosingDay(Number(e.target.value))}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="settings-closing-shift">締め日が休日の場合</Label>
            <NativeSelect
              id="settings-closing-shift"
              className="w-full"
              value={closingDayShift}
              onChange={(e) => setClosingDayShift(e.target.value as UserSettings["closingDayShift"])}
            >
              <NativeSelectOption value="none">ずらさない</NativeSelectOption>
              <NativeSelectOption value="previous">前営業日にする</NativeSelectOption>
              <NativeSelectOption value="next">翌営業日にする</NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="settings-mandatory-days">全員出社日(毎月の日、カンマ区切り 例: 1, 16)</Label>
            <Input
              id="settings-mandatory-days"
              value={mandatoryDaysText}
              onChange={(e) => setMandatoryDaysText(e.target.value)}
            />
          </div>
          <Label>
            <Checkbox checked={autoFetchHolidays} onCheckedChange={(checked) => setAutoFetchHolidays(checked === true)} />
            祝日を自動取得する
          </Label>
          <Button type="button" variant="outline" className="self-start" onClick={props.onFetchHolidays}>
            内閣府から祝日データを取得
          </Button>
          <Separator />
          <Section title="会社休日">
            <div className="flex gap-1.5">
              <Input
                type="date"
                aria-label="追加する会社休日"
                className={DATE_INPUT_CLASS}
                value={newHoliday}
                onChange={(e) => setNewHoliday(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  if (!newHoliday) return;
                  // もともと休日(土日祝)は会社休日にする意味がない
                  if (isBaseHoliday(newHoliday, props.holidays)) {
                    setValidationMessage("もともと休日です");
                    return;
                  }
                  await props.onAddCompanyHoliday(newHoliday);
                  setNewHoliday("");
                }}
              >
                追加
              </Button>
            </div>
            <ItemList>
              {props.companyHolidays.map((date) => (
                <ItemRow key={date}>
                  {date}
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="text-destructive"
                    onClick={() => props.onRemoveCompanyHoliday(date)}
                  >
                    削除
                  </Button>
                </ItemRow>
              ))}
            </ItemList>
          </Section>
          <Section title="会社営業日">
            <div className="flex gap-1.5">
              <Input
                type="date"
                aria-label="追加する会社営業日"
                className={DATE_INPUT_CLASS}
                value={newWorkingDay}
                onChange={(e) => setNewWorkingDay(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  if (!newWorkingDay) return;
                  // もともと平日は会社営業日にする意味がない
                  if (!isBaseHoliday(newWorkingDay, props.holidays)) {
                    setValidationMessage("もともと平日です");
                    return;
                  }
                  await props.onAddCompanyWorkingDay(newWorkingDay);
                  setNewWorkingDay("");
                }}
              >
                追加
              </Button>
            </div>
            <ItemList>
              {props.companyWorkingDays.map((date) => (
                <ItemRow key={date}>
                  {date}
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="text-destructive"
                    onClick={() => props.onRemoveCompanyWorkingDay(date)}
                  >
                    削除
                  </Button>
                </ItemRow>
              ))}
            </ItemList>
          </Section>
          <Separator />
          <Section title="データのリセット">
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" variant="destructive" onClick={() => setPendingReset("period")}>
                この期間をリセット
              </Button>
              <Button type="button" variant="destructive" onClick={() => setPendingReset("all")}>
                全データをリセット
              </Button>
            </div>
          </Section>
        </div>
        <DialogFooter>
          <Button type="button" variant="destructive" className="sm:mr-auto" onClick={props.onLogout}>
            ログアウト
          </Button>
          <Button type="button" variant="outline" onClick={props.onClose}>
            キャンセル
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? "保存中..." : "保存"}
          </Button>
        </DialogFooter>
      </DialogContent>
      {validationMessage && (
        <AlertDialog message={validationMessage} onClose={() => setValidationMessage(null)} />
      )}

      {pendingReset && (
        <ConfirmDialog
          message={
            pendingReset === "all"
              ? "全期間の勤怠・会社休日・会社営業日を削除します。この操作は取り消せません。よろしいですか?"
              : "この期間の勤怠・会社休日・会社営業日を削除します。この操作は取り消せません。よろしいですか?"
          }
          confirmLabel="削除する"
          onCancel={() => setPendingReset(null)}
          onConfirm={async () => {
            const scope = pendingReset;
            setPendingReset(null);
            if (scope === "all") {
              await props.onResetAll();
            } else {
              await props.onResetPeriod();
            }
          }}
        />
      )}
    </Dialog>
  );
}
