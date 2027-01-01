export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const params = await searchParams;
  return (
    <main className="section">
      <div className="wrap" style={{ maxWidth: 460 }}>
        <div className="card">
          <div className="eyebrow">Purpleclone CMS</div>
          <h1>Administrator sign in</h1>
          <form className="form" method="post" action="/api/auth/login">
            <input type="hidden" name="next" value={params.next || "/admin"} />
            <label>Email<input name="email" type="email" required autoComplete="username" /></label>
            <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
            <button className="button" type="submit">Sign in</button>
            {params.error ? <p className="notice error">Sign-in failed. Check the email and password.</p> : null}
          </form>
        </div>
      </div>
    </main>
  );
}
