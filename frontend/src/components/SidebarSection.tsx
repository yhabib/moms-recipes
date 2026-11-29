import { useId, type ReactNode } from "react";
import "./SidebarSection.css";

/** A titled group in the sidebar. */
export function SidebarSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="sidebar-section" aria-labelledby={id}>
      <h2 className="sidebar-heading" id={id}>
        {title}
      </h2>
      {children}
    </section>
  );
}
