import type { AdminUserDetail, AdminUserSummary } from "@attendance/shared";
import { useCallback, useEffect, useState } from "react";
import { deleteAdminUser, getAdminUserDetail, getAdminUsers } from "./api/admin";
import type { CurrentUser } from "./api/auth";
import { fetchCurrentUser, reauthenticate } from "./api/auth";
import { ApiError, AuthRedirectingError } from "./api/client";
import { getHolidays } from "./api/holidays";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminAgentConnectionTable } from "./components/admin/AdminAgentConnectionTable";
import { AdminUserDetailPanel } from "./components/admin/AdminUserDetailPanel";
import { AdminUserTable } from "./components/admin/AdminUserTable";
import { AuthMessage, PageStatus } from "./components/AuthMessage";
import { PageHeader } from "./components/Header";
import { AlertDialog } from "./components/modals/AlertDialog";
import { filterUsersBelowRate } from "./utils/adminUtils";

export default function AdminApp() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [reauthenticating, setReauthenticating] = useState(false);

  const [offsetMonths, setOffsetMonths] = useState(0);
  const [users, setUsers] = useState<AdminUserSummary[] | null>(null);
  const [holidays, setHolidays] = useState<Set<string>>(new Set());

  const [thresholdInput, setThresholdInput] = useState("");
  const [appliedThreshold, setAppliedThreshold] = useState<number | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);

  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [connectionsRefreshKey, setConnectionsRefreshKey] = useState(0);

  useEffect(() => {
    fetchCurrentUser()
      .then((u) => setUser(u))
      .catch((err) => {
        // 再認証への遷移中はエラー画面を出さない(押下で遷移を中断させないため)
        setReauthenticating(err instanceof AuthRedirectingError);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const loadUsers = useCallback(
    () =>
      getAdminUsers(offsetMonths)
        .then((list) => setUsers(list))
        .catch((err) => {
          setAlertMessage(err instanceof ApiError ? err.message : "一覧の読み込みに失敗しました");
        }),
    [offsetMonths],
  );

  useEffect(() => {
    if (!user?.isAdmin) return;
    getHolidays()
      .then((list) => setHolidays(new Set(list)))
      .catch(() => {
        // 祝日はカレンダー表示の補助情報のため、取得失敗してもドリルダウン自体は継続する
      });
  }, [user]);

  useEffect(() => {
    if (!user?.isAdmin) return;
    loadUsers();
  }, [user, loadUsers]);

  useEffect(() => {
    if (!selectedUserId) return;
    getAdminUserDetail(selectedUserId, offsetMonths)
      .then((d) => setDetail(d))
      .catch((err) => {
        setAlertMessage(err instanceof ApiError ? err.message : "ユーザー詳細の読み込みに失敗しました");
        setSelectedUserId(null);
      });
    // 選択や期間が変わったら、次の詳細が届くまで前の内容を出さない
    return () => setDetail(null);
  }, [selectedUserId, offsetMonths]);

  const applyThreshold = () => {
    const value = Number.parseFloat(thresholdInput);
    setAppliedThreshold(Number.isFinite(value) ? value : null);
  };

  const clearThreshold = () => {
    setThresholdInput("");
    setAppliedThreshold(null);
  };

  const deleteUser = async (userId: string) => {
    try {
      await deleteAdminUser(userId);
      setSelectedUserId(null);
      setConnectionsRefreshKey((k) => k + 1);
      await loadUsers();
    } catch (err) {
      setAlertMessage(err instanceof ApiError ? err.message : "ユーザーの削除に失敗しました");
    }
  };

  if (authLoading) {
    return <PageStatus>読み込み中...</PageStatus>;
  }

  if (!user && reauthenticating) {
    return <PageStatus>再ログイン中…</PageStatus>;
  }

  if (!user) {
    return (
      <AuthMessage
        title="認証情報を取得できませんでした"
        message="Cloudflareの認証が切れている可能性があります。ページを再読み込みしてください。"
      >
        <Button type="button" onClick={reauthenticate}>
          再読み込み
        </Button>
      </AuthMessage>
    );
  }

  if (!user.isAdmin) {
    return (
      <AuthMessage title="権限がありません" message="この画面は管理者のみ利用できます。">
        <a href="/" className="text-sm underline underline-offset-4">
          通常画面へ戻る
        </a>
      </AuthMessage>
    );
  }

  const filteredUsers = users ? filterUsersBelowRate(users, appliedThreshold) : [];

  return (
    <div>
      <PageHeader
        title="管理画面"
        onPrevMonth={() => setOffsetMonths((v) => v - 1)}
        onNextMonth={() => setOffsetMonths((v) => v + 1)}
        onToday={() => setOffsetMonths(0)}
      >
        <Button asChild variant="outline" size="sm">
          <a href="/">通常画面へ</a>
        </Button>
      </PageHeader>

      <main className="mx-auto flex max-w-[1100px] flex-col items-center gap-5 p-3 sm:p-5 xl:max-w-[1400px] xl:p-8">
        <div className="flex w-full flex-wrap items-center gap-2">
          <Label htmlFor="admin-threshold">出社率の閾値(%)</Label>
          <Input
            id="admin-threshold"
            type="number"
            min={0}
            max={100}
            className="w-20"
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
          />
          <Button type="button" variant="outline" onClick={applyThreshold}>
            下回るユーザーを抽出
          </Button>
          {appliedThreshold !== null && (
            <Button type="button" variant="ghost" onClick={clearThreshold}>
              すべて表示
            </Button>
          )}
        </div>

        {users === null ? <p className="text-sm text-muted-foreground">読み込み中...</p> : <AdminUserTable users={filteredUsers} onSelectUser={setSelectedUserId} />}

        <AdminAgentConnectionTable refreshKey={connectionsRefreshKey} />
      </main>

      <Dialog open={selectedUserId !== null} onOpenChange={(open) => !open && setSelectedUserId(null)}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-[900px]"
        >
          <DialogTitle className="sr-only">ユーザー詳細</DialogTitle>
          <AdminUserDetailPanel
            detail={detail}
            holidays={holidays}
            onClose={() => setSelectedUserId(null)}
            onDelete={deleteUser}
          />
        </DialogContent>
      </Dialog>

      {alertMessage && <AlertDialog message={alertMessage} onClose={() => setAlertMessage(null)} />}
    </div>
  );
}
