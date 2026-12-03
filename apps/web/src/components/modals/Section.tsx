import { type ReactNode, useId } from "react";

interface Props {
  title: string;
  children: ReactNode;
}

/** モーダル内の見出し付きのまとまり。見出しを名前に持つ region になる */
export function Section({ title, children }: Props) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h3 id={id} className="text-sm font-medium">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** 日付やメールアドレスなどを並べ、行ごとに操作ボタンを置く一覧 */
export function ItemList({ children }: { children: ReactNode }) {
  return <ul className="flex max-h-36 flex-col divide-y overflow-y-auto">{children}</ul>;
}

export function ItemRow({ children }: { children: ReactNode }) {
  return <li className="flex items-center justify-between gap-2 py-1 text-sm break-all">{children}</li>;
}

/** 日付欄(iPhone の Safari で欄からはみ出したり中央寄せになったりするのを防ぐ) */
export const DATE_INPUT_CLASS = "appearance-none [&::-webkit-date-and-time-value]:text-left";
