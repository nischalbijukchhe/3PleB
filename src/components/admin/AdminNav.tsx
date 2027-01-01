"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Dashboard"],
  ["/admin/pages", "Pages"],
  ["/admin/platform", "Platform"],
  ["/admin/solutions", "Solutions"],
  ["/admin/products", "Products"],
  ["/admin/industries", "Industries"],
  ["/admin/insights", "Insights"],
  ["/admin/media", "Media"],
  ["/admin/navigation", "Navigation"],
  ["/admin/menus", "Menus"],
  ["/admin/forms", "Forms"],
  ["/admin/enquiries", "Enquiries"],
  ["/admin/users", "Users"],
  ["/admin/settings", "Settings"],
  ["/admin/activity-logs", "Activity logs"],
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav>
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className={pathname === href || (href !== "/admin" && pathname.startsWith(href)) ? "active" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
