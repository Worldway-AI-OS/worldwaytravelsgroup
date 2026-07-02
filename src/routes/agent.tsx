import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { portal, type PortalUser } from "@/lib/portal-store";
import { PortalShell } from "@/components/portal-shell";

export const Route = createFileRoute("/agent")({
  head: () => ({ meta: [{ title: "Agent Portal — Worldway Travels Group" }] }),
  component: AgentLayout,
});

function AgentLayout() {
  const nav = useNavigate();
  const [me, setMe] = useState<PortalUser | null>(null);
  useEffect(() => {
    const s = portal.session();
    if (!s) { nav({ to: "/auth" }); return; }
    if (s.role !== "agent" && s.role !== "admin" && s.role !== "super_admin") { nav({ to: "/account" }); return; }
    setMe(s);
  }, [nav]);
  if (!me) return null;
  return (
    <PortalShell user={me} label="Agent" compact>
      <Outlet />
    </PortalShell>
  );
}