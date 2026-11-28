import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { INSTALL_PROMPT_GLOBAL, installCaptureScript, installState, isIos } from "@/lib/install";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";

const env = { standalone: false, hasPrompt: false, userAgent: CHROME, touchPoints: 0 };

describe("installState", () => {
  it("aberto como app, já está instalado", () => {
    expect(installState({ ...env, standalone: true, hasPrompt: true })).toBe("installed");
  });

  it("com o aviso do navegador, dá para instalar pelo botão", () => {
    expect(installState({ ...env, hasPrompt: true })).toBe("available");
  });

  it("no iPhone e no iPad, a instalação é pelo menu Compartilhar", () => {
    expect(installState({ ...env, userAgent: IPHONE })).toBe("ios");
    // o iPad se apresenta como Mac, mas tem tela de toque
    expect(installState({ ...env, userAgent: MAC, touchPoints: 5 })).toBe("ios");
  });

  it("sem aviso nem iOS, não dá para oferecer o botão", () => {
    expect(installState(env)).toBe("unsupported");
    expect(installState({ ...env, userAgent: MAC })).toBe("unsupported");
  });
});

describe("isIos", () => {
  it("reconhece iPhone e iPad, e não um Mac de verdade", () => {
    expect(isIos(IPHONE, 5)).toBe(true);
    expect(isIos(MAC, 5)).toBe(true);
    expect(isIos(MAC, 0)).toBe(false);
    expect(isIos(CHROME, 0)).toBe(false);
  });
});

describe("installCaptureScript", () => {
  it("guarda o evento, cancela a faixa do navegador e avisa o app", () => {
    const listeners: Record<string, (e: Event) => void> = {};
    const dispatched: string[] = [];
    const fakeWindow = {
      addEventListener: (name: string, fn: (e: Event) => void) => (listeners[name] = fn),
      dispatchEvent: (e: Event) => dispatched.push(e.type),
    } as Record<string, unknown>;
    new Function("window", installCaptureScript())(fakeWindow);

    let prevented = false;
    const event = { preventDefault: () => (prevented = true) } as unknown as Event;
    listeners.beforeinstallprompt(event);
    expect(prevented).toBe(true);
    expect(fakeWindow[INSTALL_PROMPT_GLOBAL]).toBe(event);
    expect(dispatched).toEqual(["fiinance:installable"]);
  });
});

describe("manifest", () => {
  it("tem o que os navegadores pedem para instalar", () => {
    const m = manifest();
    expect(m).toMatchObject({ name: "FIInance", start_url: "/app", display: "standalone" });
    const sizes = m.icons?.map((i) => `${i.sizes} ${i.purpose}`);
    expect(sizes).toEqual(expect.arrayContaining(["192x192 any", "512x512 any", "512x512 maskable"]));
  });
});
