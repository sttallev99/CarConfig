import { useEffect, useState } from "react";
import { api } from "./api/client";
import { AccountDialog } from "./components/AccountDialog";
import { CameraBar } from "./components/CameraBar";
import { Header } from "./components/Header";
import { LiveDialog } from "./components/LiveDialog";
import { OptionPicker } from "./components/OptionPicker";
import { PriceBar } from "./components/PriceBar";
import { Viewer } from "./components/Viewer";
import { useLiveSync } from "./hooks/useLiveSync";
import { useConfigurator } from "./store/useConfigurator";

const MODEL_SLUG = "bravado-v8";
const params = new URLSearchParams(location.search);

export default function App() {
  const load = useConfigurator((s) => s.load);
  const applyCodes = useConfigurator((s) => s.applyCodes);
  const error = useConfigurator((s) => s.error);

  const [dialog, setDialog] = useState<"account" | "live" | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(params.get("session"));
  const [isHost, setIsHost] = useState(false);
  const live = useLiveSync(sessionId, isHost);

  // Load the model; if the URL has ?config=CODE, restore that saved configuration
  useEffect(() => {
    void (async () => {
      await load(MODEL_SLUG);
      const code = params.get("config");
      if (code) {
        try {
          const saved = await api.getConfiguration(code);
          applyCodes(saved.option_codes);
        } catch {
          useConfigurator.setState({ error: `Configuration ${code} was not found.` });
        }
      }
    })();
  }, [load, applyCodes]);

  function openLive() {
    if (!sessionId) {
      const id = crypto.randomUUID().slice(0, 8);
      setSessionId(id);
      setIsHost(true);
      // Keep the session in the address bar, so a reload stays in the same session
      const url = new URL(location.href);
      url.searchParams.set("session", id);
      history.replaceState(null, "", url);
    }
    setDialog("live");
  }

  return (
    <div className="app">
      <Header onAccount={() => setDialog("account")} onLive={openLive} liveConnected={live.connected} />
      {error && <p className="error banner">{error}</p>}

      <main className="layout">
        <section className="viewer">
          <Viewer />
          <CameraBar />
        </section>
        <aside className="panel">
          <OptionPicker />
          <PriceBar />
        </aside>
      </main>

      {dialog === "account" && <AccountDialog onClose={() => setDialog(null)} />}
      {dialog === "live" && sessionId && (
        <LiveDialog sessionId={sessionId} connected={live.connected} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}
