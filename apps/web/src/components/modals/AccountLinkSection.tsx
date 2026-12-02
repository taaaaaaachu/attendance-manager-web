import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "../../api/client";
import {
  acceptLinkRequest,
  cancelLinkRequest,
  getLinkState,
  leaveLink,
  type LinkState,
  rejectLinkRequest,
  removeMember,
  sendLinkRequest,
} from "../../api/links";
import { ConfirmDialog } from "./ConfirmDialog";
import { ItemList, ItemRow, Section } from "./Section";

interface Props {
  /** 連携状態が変わったとき(承認・解除など)に親へ通知し、カレンダー全体を再読み込みさせる */
  onChanged: () => void | Promise<void>;
}

/**
 * 設定モーダル内の「アカウント連携」セクション。
 * 複数のメールアドレスを1つのカレンダーに束ねる申請・承認・解除をここで行う。
 */
export function AccountLinkSection({ onChanged }: Props) {
  const [state, setState] = useState<LinkState | null>(null);
  const [targetEmail, setTargetEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingAccept, setPendingAccept] = useState<string | null>(null);

  const reload = useCallback(() => getLinkState().then((s) => setState(s)), []);

  useEffect(() => {
    reload().catch((e) => setError(e instanceof ApiError ? e.message : "連携状態の取得に失敗しました"));
  }, [reload]);

  /** 連携操作を実行し、失敗時はエラー表示、成功時はローカルと親を再読み込みする */
  const run = async (action: () => Promise<unknown>, notifyParent: boolean) => {
    setError(null);
    setBusy(true);
    try {
      await action();
      await reload();
      if (notifyParent) await onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "操作に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (
      <Section title="アカウント連携">
        <p className="text-sm text-muted-foreground">読み込み中...</p>
      </Section>
    );
  }

  // 連携メンバーとしてログイン中(誰かのカレンダーを共有している)
  if (state.owner) {
    return (
      <Section title="アカウント連携">
        <p className="text-sm text-muted-foreground">
          現在 <strong className="break-all text-foreground">{state.owner}</strong> のカレンダーを共有中です。
          <br />
          連携中はこのアカウント自身のデータは表示されません(解除すると元に戻ります)。
        </p>
        <Button
          type="button"
          variant="destructive"
          className="self-start"
          disabled={busy}
          onClick={() => run(() => leaveLink(), true)}
        >
          連携を解除する
        </Button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </Section>
    );
  }

  return (
    <Section title="アカウント連携">
      <p className="text-sm text-muted-foreground">
        別のメールアドレスをこのカレンダーに招くと、そのアドレスでログインしても同じカレンダーを見られます。
      </p>
      <div className="flex gap-1.5">
        <Input
          type="email"
          placeholder="招くメールアドレス"
          value={targetEmail}
          onChange={(e) => setTargetEmail(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy || !targetEmail}
          onClick={() =>
            run(async () => {
              await sendLinkRequest(targetEmail.trim().toLowerCase());
              setTargetEmail("");
            }, false)
          }
        >
          申請する
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {state.incoming.length > 0 && (
        <div className="mt-1">
          <p className="text-sm">受信した連携申請</p>
          <ItemList>
            {state.incoming.map((req) => (
              <ItemRow key={req.email}>
                {req.email}
                <span className="inline-flex shrink-0 gap-1">
                  <Button type="button" size="xs" disabled={busy} onClick={() => setPendingAccept(req.email)}>
                    承認
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    disabled={busy}
                    onClick={() => run(() => rejectLinkRequest(req.email), false)}
                  >
                    却下
                  </Button>
                </span>
              </ItemRow>
            ))}
          </ItemList>
        </div>
      )}
      {state.outgoing.length > 0 && (
        <div className="mt-1">
          <p className="text-sm">送信した連携申請(承認待ち)</p>
          <ItemList>
            {state.outgoing.map((req) => (
              <ItemRow key={req.email}>
                {req.email}
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={busy}
                  onClick={() => run(() => cancelLinkRequest(req.email), false)}
                >
                  取消
                </Button>
              </ItemRow>
            ))}
          </ItemList>
        </div>
      )}
      {state.members.length > 0 && (
        <div className="mt-1">
          <p className="text-sm">このカレンダーを共有中のメンバー</p>
          <ItemList>
            {state.members.map((member) => (
              <ItemRow key={member}>
                {member}
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-destructive"
                  disabled={busy}
                  onClick={() => run(() => removeMember(member), false)}
                >
                  解除
                </Button>
              </ItemRow>
            ))}
          </ItemList>
        </div>
      )}
      {pendingAccept && (
        <ConfirmDialog
          message={`${pendingAccept} のカレンダーを共有します。承認すると、このアカウント自身のデータは連携中は表示されなくなります(解除すると元に戻ります)。よろしいですか?`}
          confirmLabel="承認する"
          onCancel={() => setPendingAccept(null)}
          onConfirm={async () => {
            const requester = pendingAccept;
            setPendingAccept(null);
            await run(() => acceptLinkRequest(requester), true);
          }}
        />
      )}
    </Section>
  );
}
