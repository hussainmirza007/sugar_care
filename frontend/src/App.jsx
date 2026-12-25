import { useRef, useState } from "react";
import Shell from "./components/Shell.jsx";
import StepBar from "./components/StepBar.jsx";
import Home from "./pages/Home.jsx";
import Paste from "./pages/Paste.jsx";
import Check from "./pages/Check.jsx";
import Done from "./pages/Done.jsx";
import AdminApp from "./admin/AdminApp.jsx";
import { api } from "./api.js";
import { emptyFields, fromServer, validate } from "./fields.js";

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

export default function App() {
  const [screen, setScreen] = useState("home"); // home | paste | check | done | admin
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [text, setText] = useState("");
  const [fields, setFields] = useState(emptyFields());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Same id for every try of one report, so a double tap or retry never adds it twice
  const submissionId = useRef(newId());

  async function extract() {
    if (busy) return;
    if (!name.trim() || !code.trim() || !text.trim()) {
      setError("Please enter your name, code and the report.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const data = await api("/api/extract", { name: name.trim(), code: code.trim(), text });
      setFields(fromServer(data.fields));
      setScreen("check");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (busy) return;
    const problem = validate(fields);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api("/api/reports", {
        submission_id: submissionId.current,
        name: name.trim(),
        code: code.trim(),
        original_text: text,
        fields,
      });
      setScreen("done");
    } catch (e) {
      setError(e.message); // text and fields stay, so the user can retry
    } finally {
      setBusy(false);
    }
  }

  function submitAnother() {
    submissionId.current = newId();
    setText("");
    setFields(emptyFields());
    setError("");
    setScreen("paste");
  }

  if (screen === "home") {
    return (
      <Shell>
        <Home onUser={() => setScreen("paste")} onAdmin={() => setScreen("admin")} />
      </Shell>
    );
  }

  if (screen === "admin") {
    return (
      <Shell wide>
        <AdminApp onExit={() => setScreen("home")} />
      </Shell>
    );
  }

  const stepIndex = { paste: 0, check: 1, done: 2 }[screen];

  return (
    <Shell>
      <StepBar current={stepIndex} />
      {screen === "paste" && (
        <Paste
          name={name} setName={setName}
          code={code} setCode={setCode}
          text={text} setText={setText}
          busy={busy} error={error}
          onContinue={extract}
        />
      )}
      {screen === "check" && (
        <Check
          fields={fields} setFields={setFields}
          busy={busy} error={error}
          onBack={() => { setError(""); setScreen("paste"); }}
          onConfirm={confirm}
        />
      )}
      {screen === "done" && <Done onAgain={submitAnother} />}
    </Shell>
  );
}
