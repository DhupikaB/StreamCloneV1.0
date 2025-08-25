// src/pages/Login.tsx
import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import api from "@/api/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as any)?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginMut = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      // FastAPI OAuth2PasswordRequestForm expects x-www-form-urlencoded with "username" + "password"
      const body = new URLSearchParams();
      body.set("username", email);
      body.set("password", password);

      const res = await api.post("/auth/login", body); // axios interceptor sets proper headers
      return res.data as { access_token: string; token_type: string };
    },
    onSuccess: async (data) => {
      // Persist token in both store and localStorage
      try {
        useAuthStore.setState({ accessToken: data.access_token, isAuthenticated: true });
      } catch {}
      localStorage.setItem("auth", JSON.stringify(data));

      toast.success("Signed in");
      navigate(redirectTo, { replace: true });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.detail ||
        (typeof err?.response?.data === "string" ? err.response.data : "") ||
        "Login failed. Check your email and password.";
      toast.error(msg);
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password.");
      return;
    }
    loginMut.mutate({ email, password });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-border p-6 glass"
      >
        <h1 className="text-xl font-semibold">Welcome Back</h1>
        <p className="text-sm text-muted-foreground mb-2">
          Sign in to continue watching.
        </p>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        <Button type="submit" className="w-full" disabled={loginMut.isPending}>
          {loginMut.isPending ? "Loading..." : "Sign in"}
        </Button>

        <div className="text-sm text-muted-foreground text-center">
          Don’t have an account?{" "}
          <Link to="/register" className="text-primary hover:underline">
            Sign up
          </Link>
        </div>
      </form>
    </div>
  );
}
