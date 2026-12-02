import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  title: string;
  message: string;
  /** 再読み込みボタンや戻るリンクなど */
  children: ReactNode;
}

/** 認証情報が取れない・権限が無いときに、画面中央に出す1枚のカード */
export function AuthMessage({ title, message, children }: Props) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-destructive">{message}</p>
          {children}
        </CardContent>
      </Card>
    </div>
  );
}

/** 認証の確認中などに出す1行の表示 */
export function PageStatus({ children }: { children: ReactNode }) {
  return <p className="p-6 text-sm text-muted-foreground">{children}</p>;
}
