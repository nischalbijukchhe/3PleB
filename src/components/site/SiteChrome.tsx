import Link from "next/link";
import { getMenu, getSettings } from "@/lib/queries";

export async function SiteHeader() {
  const [settings, items] = await Promise.all([getSettings(), getMenu("main")]);
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link className="brand" href="/">
          {settings.siteName || "Purpleclone"}
        </Link>
        <nav className="nav" aria-label="Main">
          {items.map((item) => (
            <span key={item.id}>
              <a className={item.cta ? "cta" : undefined} href={item.href} rel={item.external ? "noreferrer" : undefined}>
                {item.label}
              </a>
              {item.children.length ? (
                <span className="nav">
                  {item.children.map((child) => (
                    <a key={child.id} href={child.href}>
                      {child.label}
                    </a>
                  ))}
                </span>
              ) : null}
            </span>
          ))}
        </nav>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const [settings, items] = await Promise.all([getSettings(), getMenu("footer")]);
  return (
    <footer className="site-footer">
      <div className="wrap stack">
        <div className="bar">
          <div>
            <div className="brand">{settings.siteName || "Purpleclone"}</div>
            <p>{settings.tagline}</p>
          </div>
          <nav className="nav" aria-label="Footer">
            {items.map((item) => (
              <a key={item.id} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <p>{settings.footerNote}</p>
      </div>
    </footer>
  );
}
