import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useAuth, isEditorTaskDone } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Loader2, Sparkles } from "lucide-react";
import { Turnstile, TurnstileHandle } from "@/components/Turnstile";
import { Logo } from "@/components/Logo";
import { isMockEnabled } from "@/mock/mockAdapter";

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const navigate = useNavigate();
  const { login: contextLogin, loginAsDev } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [isVerifyingTurnstile, setIsVerifyingTurnstile] = useState(false);
  const [error, setError] = useState("");
  const turnstileRef = useRef<TurnstileHandle>(null);

  const siteKey =
    import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY ||
    "0x4AAAAAAEweDNObcBoKwk6P";

  const loginMutation = useMutation({
    mutationFn: (token?: string) =>
      contextLogin(email, password, token || turnstileToken),
    onSuccess: (res: any) => {
      console.log("[LoginForm] Login successful, checking user role & tasks...");
      const userPayload = res?.user || res?.data?.user;
      const isEditor =
        userPayload?.role === "editor" ||
        (Array.isArray(userPayload?.roles) && userPayload.roles.includes("editor")) ||
        (email && email.toLowerCase().includes("editor"));
      const isTaskDone = isEditorTaskDone({
        pendingTask: userPayload?.pendingTask || null,
        hasCompletedTask: userPayload?.hasCompletedTask === true,
      } as any);

      if (isEditor && !isTaskDone) {
        navigate("/editor/survey-task", { replace: true });
      } else {
        navigate("/admin", { replace: true });
      }
    },
    onError: (err: any) => {
      const errMsg =
        err.message || "Email atau password salah. Silakan coba lagi.";
      console.error("[LoginForm] Login error:", errMsg);
      setError(errMsg);
      setIsVerifyingTurnstile(false);
      setTurnstileToken("");
      turnstileRef.current?.reset();
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }

    if (siteKey && !turnstileToken) {
      setIsVerifyingTurnstile(true);
      turnstileRef.current?.execute();
      return;
    }

    loginMutation.mutate(turnstileToken);
  };

  const handleTurnstileVerify = (token: string) => {
    setTurnstileToken(token);
    setIsVerifyingTurnstile(false);
    setError("");
    if (email && password) {
      loginMutation.mutate(token);
    }
  };

  return (
    <div className={cn("w-full", className)} {...props}>
      <form onSubmit={handleSubmit} className="w-full space-y-6">
        <FieldSet className="w-full">
          <div className="flex flex-col items-center justify-center mb-6">
            <Logo height={42} className="text-foreground" />
          </div>

          <FieldGroup className="gap-4">
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive font-medium">
                {error}
              </div>
            )}

            <Field>
              <FieldLabel htmlFor="password">User Name</FieldLabel>
              <Input
                id="email"
                type="text"
                placeholder="Username atau Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loginMutation.isPending}
                required
                autoFocus
                autoComplete="username"
              />
            </Field>

            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="password">Kata Sandi</FieldLabel>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loginMutation.isPending}
                required
                autoComplete="current-password"
              />
            </Field>

            {siteKey && (
              <Turnstile
                ref={turnstileRef}
                siteKey={siteKey}
                onVerify={handleTurnstileVerify}
                onExpire={() => setTurnstileToken("")}
                onError={() => {
                  setIsVerifyingTurnstile(false);
                  setError("Verifikasi keamanan Cloudflare gagal dimuat.");
                }}
              />
            )}

            <Button
              type="submit"
              className="w-full h-10 font-semibold mt-2"
              disabled={loginMutation.isPending || isVerifyingTurnstile}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Memproses Masuk...
                </>
              ) : isVerifyingTurnstile ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Memverifikasi Keamanan...
                </>
              ) : (
                "Login"
              )}
            </Button>

            {isMockEnabled() && (
              <>
                <div className="relative my-1">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border/60" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase">
                    <span className="bg-background px-2 text-muted-foreground font-medium">mode lokal dev</span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500 gap-2 font-medium"
                  onClick={() => loginAsDev()}
                >
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  Masuk Cepat Mode Dev (Offline / Mock)
                </Button>
              </>
            )}
          </FieldGroup>
        </FieldSet>
      </form>
    </div>
  );
}
export default LoginForm;