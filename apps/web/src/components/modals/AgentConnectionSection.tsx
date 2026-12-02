import { useCallback, useEffect, useState } from "react";
import {
  type AgentConnection,
  issueAgentToken,
  listAgentConnections,
  revokeAgentConnection,
} from "../../api/agentConnections";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "../../api/client";
import { ConfirmDialog } from "./ConfirmDialog";
import { ItemList, ItemRow, Section } from "./Section";

const CODE_CLASS = "rounded bg-muted px-1 py-0.5 font-mono text-xs break-all";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("ja-JP");

/**
 * 設定モーダル内の「エージェント接続」セクション。
 * AIエージェントがMCPでこのカレンダーを操作するための接続の一覧・手動発行・取り消しをここで行う。
 */
export function AgentConnectionSection() {
  const [connections, setConnections] = useState<AgentConnection[] | null>(null);
  const [name, setName] = useState("");
  const [issuedToken, setIssuedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingRevoke, setPendingRevoke] = useState<AgentConnection | null>(null);

  const reload = useCallback(() => listAgentConnections().then((list) => setConnections(list)), []);

  useEffect(() => {
    reload().catch((e) => setError(e instanceof ApiError ? e.message : "接続の一覧の取得に失敗しました"));
  }, [reload]);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await action();
      await reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "操作に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  const copyToken = async () => {
    if (!issuedToken) return;
    try {
      await navigator.clipboard.writeText(issuedToken);
      setCopied(true);
    } catch {
      // 失敗を黙って捨てると「押しても何も起きない」ように見えるため、必ず画面に出す
      setError("コピーできませんでした。トークンを選択して手動でコピーしてください");
    }
  };

  return (
    <Section title="エージェント接続">
      <p className="text-sm text-muted-foreground">
        AIエージェントが MCP(<code className={CODE_CLASS}>{`${window.location.origin}/mcp`}</code>)でこのカレンダーを操作できます。
        OAuth に対応したエージェントはこの URL を登録するだけで、許可画面から接続できます。対応していなければ、ここでトークンを発行してください。
      </p>
      <div className="flex gap-1.5">
        <Input
          type="text"
          placeholder="接続の名前(例: dots)"
          maxLength={50}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy || !name.trim()}
          onClick={() =>
            run(async () => {
              const { token } = await issueAgentToken(name.trim());
              setIssuedToken(token);
              setCopied(false);
              setName("");
            })
          }
        >
          トークンを発行
        </Button>
      </div>
      {issuedToken && (
        <Alert>
          <AlertDescription className="flex flex-col gap-1.5">
            <span>
              このトークンは今しか表示されません。エージェントの設定に{" "}
              <code className={CODE_CLASS}>Authorization: Bearer …</code> として登録してください。
            </span>
            <span className="flex gap-1.5">
              <Input
                type="text"
                readOnly
                value={issuedToken}
                aria-label="発行したトークン"
                className="font-mono"
                onFocus={(e) => e.target.select()}
              />
              <Button type="button" variant="outline" onClick={copyToken}>
                {copied ? "コピーしました" : "コピー"}
              </Button>
            </span>
          </AlertDescription>
        </Alert>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {connections === null ? (
        <p className="text-sm text-muted-foreground">読み込み中...</p>
      ) : connections.length === 0 ? (
        <p className="text-sm text-muted-foreground">接続はありません</p>
      ) : (
        <ItemList>
          {connections.map((c) => (
            <ItemRow key={c.id}>
              <span>
                {c.name}
                <span className="text-xs text-muted-foreground">
                  {" "}
                  ({c.origin}・作成 {formatDate(c.createdAt)}・最終利用 {formatDate(c.lastUsedAt)})
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-destructive"
                disabled={busy}
                onClick={() => setPendingRevoke(c)}
              >
                取り消し
              </Button>
            </ItemRow>
          ))}
        </ItemList>
      )}
      {pendingRevoke && (
        <ConfirmDialog
          message={`「${pendingRevoke.name}」の接続を取り消します。このエージェントはカレンダーを操作できなくなります。よろしいですか?`}
          confirmLabel="取り消す"
          onCancel={() => setPendingRevoke(null)}
          onConfirm={async () => {
            const target = pendingRevoke;
            setPendingRevoke(null);
            await run(() => revokeAgentConnection(target.id));
          }}
        />
      )}
    </Section>
  );
}
