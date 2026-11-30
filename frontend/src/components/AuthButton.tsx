import { shortPrincipal, useAuth } from "../auth";
import { Button } from "./controls/Button";
import "./AuthButton.css";

/** Signs the user in or out with Internet Identity. */
export function AuthButton() {
  const { status, principal, signIn, signOut } = useAuth();

  if (status === "loading") {
    return (
      <div className="auth">
        <span className="muted">Checking sign-in…</span>
      </div>
    );
  }

  if (status === "signedOut" || principal === null) {
    return (
      <div className="auth">
        <Button variant="ghost" size="small" className="auth-action" onClick={() => void signIn()}>
          Sign in
        </Button>
      </div>
    );
  }

  const text = principal.toText();
  return (
    <div className="auth">
      <span className="auth-principal" title={text}>
        {shortPrincipal(text)}
      </span>
      <Button variant="ghost" size="small" className="auth-action" onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  );
}
