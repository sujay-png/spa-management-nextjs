"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { LoginFormValues, LoginFormErrors } from '@/models/types';
import { validateLoginForm } from '@/lib/validators';
import { authService } from "../actions/auth-actions";

export function LoginForm() {
  const router = useRouter();
  const emailInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<LoginFormValues>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Focus email input when page opens
  useEffect(() => {
    
    emailInputRef.current?.focus();
  }, []);

  const handleChange = (field: keyof LoginFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };
    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const validationErrors = validateLoginForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);

    try {
      await authService.login(form.email, form.password);
      router.push("/dashboard");
    } catch (err: any) {
      setErrors({ email: err.message || "Invalid login credentials" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[448px] rounded-2xl border border-border bg-card p-6 sm:p-10 shadow-xs">
      {/* Header: Logo, Title, Subtitle */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground shadow-xs">
          S
        </div>
        <h1 className="mt-4 text-2xl sm:text-[28px] font-heading font-semibold text-foreground tracking-tight leading-tight">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground font-sans">
          Enter your details to manage your spa
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5 font-sans">
        {/* Email Field */}
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email" className="text-xs font-semibold text-foreground">
            Email
          </FieldLabel>
          <Input
            ref={emailInputRef}
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => handleChange("email", e.target.value)}
            placeholder="you@example.com"
            disabled={loading}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className="h-11 rounded-xl bg-background border-border/70 text-sm placeholder:text-muted-foreground/60"
          />
          {errors.email && (
            <FieldError id="email-error" className="text-xs text-destructive">
              {errors.email}
            </FieldError>
          )}
        </Field>

        {/* Password Field */}
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password" className="text-xs font-semibold text-foreground">
            Password
          </FieldLabel>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => handleChange("password", e.target.value)}
              placeholder="Enter your password"
              disabled={loading}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              className="h-11 pr-11 rounded-xl bg-background border-border/70 text-sm placeholder:text-muted-foreground/60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <FieldError id="password-error" className="text-xs text-destructive">
              {errors.password}
            </FieldError>
          )}
        </Field>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium cursor-pointer transition-colors shadow-xs mt-2"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing in...</span>
            </span>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>
    </Card>
  );
}

