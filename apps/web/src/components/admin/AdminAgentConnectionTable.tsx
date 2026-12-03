import { useCallback, useEffect, useState } from "react";
import { getAdminAgentConnections, revokeAdminAgentConnection } from "../../api/admin";
import type { AgentConnection } from "../../api/agentConnections";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError } from "../../api/client";
import { ConfirmDialog } from "../modals/ConfirmDialog";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("ja-JP");

interface Props {
  /** 値が変わるたびに一覧を読み直す(ユーザー削除で接続も消えるため) */
  refreshKey: number;
}

/**
 * 全ユーザーのエージェント接続の一覧。/mcp はAccessを通らないため、Accessのポリシーから外した人の
 * 接続はここで取り消す。ユーザー一覧は勤怠記録から作られるので、記録の無い人の接続もここに出す。
 */
export function AdminAgentConnectionTable({ refreshKey }: Props) {
  const [connections, setConnections] = useState<AgentConnection[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingRevoke, setPendingRevoke] = useState<AgentConnection | null>(null);

  const reload = useCallback(
    () =>
      getAdminAgentConnections()
        .then((list) => setConnections(list))
        .catch((e) => {
          setError(e instanceof ApiError ? e.message : "エージェント接続の読み込みに失敗しました");
        }),
    [],
  );

  useEffect(() => {
    reload();
  }, [reload, refreshKey]);

  const revoke = async (target: AgentConnection) => {
    setError(null);
    try {
      await revokeAdminAgentConnection(target.id);
      await reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "取り消しに失敗しました");
    }
  };

  return (
    <section className="mt-6 flex w-full flex-col gap-3">
      <h2 className="text-lg font-semibold">エージェント接続</h2>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {connections === null ? (
        <p className="text-sm text-muted-foreground">読み込み中...</p>
      ) : connections.length === 0 ? (
        <p className="text-sm text-muted-foreground">接続はありません。</p>
      ) : (
        <Card className="w-full py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>発行者</TableHead>
                <TableHead>名前</TableHead>
                <TableHead>接続元</TableHead>
                <TableHead>作成日</TableHead>
                <TableHead>最終利用日</TableHead>
                <TableHead>
                  <span className="sr-only">操作</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {connections.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.userEmail}</TableCell>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.origin}</TableCell>
                  <TableCell className="tabular-nums">{formatDate(c.createdAt)}</TableCell>
                  <TableCell className="tabular-nums">{formatDate(c.lastUsedAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button type="button" variant="destructive" size="sm" onClick={() => setPendingRevoke(c)}>
                      取り消し
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      {pendingRevoke && (
        <ConfirmDialog
          message={`${pendingRevoke.userEmail} の「${pendingRevoke.name}」の接続を取り消します。よろしいですか?`}
          confirmLabel="取り消す"
          onCancel={() => setPendingRevoke(null)}
          onConfirm={async () => {
            const target = pendingRevoke;
            setPendingRevoke(null);
            await revoke(target);
          }}
        />
      )}
    </section>
  );
}
