import { describe, expect, it } from "vitest";
import indexHtml from "../../index.html?raw";
import { pwaOptions } from "../../pwa.config";

describe("pwaOptions", () => {
  it("autoUpdateだが、自動リロードのためregisterSWを手動で呼べるようinjectRegisterはfalseにする", () => {
    expect(pwaOptions.registerType).toBe("autoUpdate");
    expect(pwaOptions.injectRegister).toBe(false);
  });

  it("manifestに必須フィールドと192/512サイズのアイコンが含まれる", () => {
    const manifest = pwaOptions.manifest;
    if (!manifest) throw new Error("manifestが無効化されている");

    expect(manifest.name).toBe("出社・在宅管理");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");

    const icons = manifest.icons ?? [];
    const sizes = icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");

    const maskable = icons.find((icon) => icon.purpose === "maskable");
    expect(maskable).toBeDefined();
  });

  it("テーマカラーを manifest と index.html でそろえる", () => {
    const manifest = pwaOptions.manifest;
    if (!manifest) throw new Error("manifestが無効化されている");

    expect(indexHtml).toContain(`<meta name="theme-color" content="${manifest.theme_color}" />`);
  });

  it("/api/配下はNetworkOnlyでキャッシュしない", () => {
    const runtimeCaching = pwaOptions.workbox?.runtimeCaching;
    expect(runtimeCaching).toBeDefined();

    // workboxのRegExpRouteはパスではなくフルURLに対してテストするため、RegExpの
    // パス先頭一致パターンは決してマッチしない(死んだルールになる)。関数形式で、
    // 実際にルーティング時へ渡されるのと同じフルURLでマッチすることを確認する。
    const matches = (url: URL) =>
      runtimeCaching?.find((rule) => {
        const pattern = rule.urlPattern;
        return typeof pattern === "function" && pattern({ url } as Parameters<typeof pattern>[0]);
      });

    const apiRule = matches(new URL("https://example.com/api/records"));
    expect(apiRule).toBeDefined();
    expect(apiRule?.handler).toBe("NetworkOnly");

    expect(matches(new URL("https://example.com/assets/index.js"))).toBeUndefined();
  });

  it("navigateFallbackDenylistで/api/配下をSPAフォールバック対象から除外する", () => {
    const denylist = pwaOptions.workbox?.navigateFallbackDenylist;
    expect(denylist?.some((pattern) => pattern.test("/api/records"))).toBe(true);
    expect(denylist?.some((pattern) => pattern.test("/settings"))).toBe(false);
  });

  it("navigateFallbackDenylistで/cdn-cgi/配下(Accessの認証コールバック等)を除外する", () => {
    // /cdn-cgi/access/authorizedをSWが横取りするとCF_Authorization Cookieが設定されず
    // 認証ループに陥る(2026-07-07に本番で発生)。Cloudflare予約パス全体を除外する
    const denylist = pwaOptions.workbox?.navigateFallbackDenylist;
    expect(denylist?.some((pattern) => pattern.test("/cdn-cgi/access/authorized"))).toBe(true);
  });

  it("navigateFallbackDenylistで/oauth/配下(エージェント接続の同意画面)を除外する", () => {
    const denylist = pwaOptions.workbox?.navigateFallbackDenylist;
    expect(denylist?.some((pattern) => pattern.test("/oauth/authorize"))).toBe(true);
  });
});
