// src/pages/Register.tsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import api from "@/api/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

export default function Register() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // If you want to block access when already signed-in:
  if (isAuthenticated) {
    navigate("/", { replace: true });
  }

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const registerMut = useMutation({
    mutationFn: async () => {
      // FastAPI register expects JSON: { email, password }
      const res = await api.post("/auth/register", { email, password });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Account created. Please sign in.");
      navigate("/login", { replace: true });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.detail ||
        (typeof err?.response?.data === "string" ? err.response.data : "") ||
        "Registration failed";
      toast.error(msg);
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password.");
      return;
    }
    registerMut.mutate();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-border p-6 glass"
      >
        <h1 className="text-xl font-semibold">Create Account</h1>
        <p className="text-sm text-muted-foreground mb-2">
          Sign up to start watching.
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
            autoComplete="new-password"
          />
        </div>

        <Button type="submit" className="w-full" disabled={registerMut.isPending}>
          {registerMut.isPending ? "Creating..." : "Sign up"}
        </Button>

        <div className="text-sm text-muted-foreground text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </div>
      </form>
    </div>
  );
}
