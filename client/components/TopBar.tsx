type TopBarProps = {
  status: "loading" | "ready" | "error";
  kid: string | null;
};

export function TopBar({ status, kid }: TopBarProps) {
  return (
    <header className="topbar">
      <h1 className="brand">JWE inspector</h1>
      <p className="status">
        {status === "ready" && kid && (
          <>
            <span className="status-dot status-ok" aria-hidden="true" />
            <span>
              Key registered<span className="status-kid">, kid <code>{kid.slice(0, 10)}…</code></span>
            </span>
          </>
        )}
        {status === "error" && (
          <>
            <span className="status-dot status-fail" aria-hidden="true" />
            Server unreachable
          </>
        )}
        {status === "loading" && "Connecting…"}
      </p>
    </header>
  );
}
