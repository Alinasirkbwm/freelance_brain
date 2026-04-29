"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Loader2, Check } from "lucide-react";
import Link from "next/link";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const supabase = createClient();

  async function handleSignup() {
    if (password.length < 8) { setError("Password must be at least 8 characters"); return; }
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/api/stripe/checkout` }
    });
    if (error) { setError(error.message); setLoading(false); return; }
    setDone(true);
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <Brain className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle>Start your free trial</CardTitle>
          <CardDescription>7 days free, then $19/month</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {done ? (
            <div className="text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <Check className="h-6 w-6 text-green-600" />
              </div>
              <p className="font-semibold">Check your email!</p>
              <p className="text-sm text-muted-foreground">We sent a confirmation link. Click it to activate your account and start your free trial.</p>
            </div>
          ) : (
            <>
              {["Email", "Password"].map((field) => (
                <div key={field} className="space-y-2">
                  <Label htmlFor={field.toLowerCase()}>{field}</Label>
                  <Input
                    id={field.toLowerCase()}
                    type={field === "Password" ? "password" : "email"}
                    placeholder={field === "Password" ? "Min 8 characters" : "you@example.com"}
                    value={field === "Email" ? email : password}
                    onChange={e => field === "Email" ? setEmail(e.target.value) : setPassword(e.target.value)}
                  />
                </div>
              ))}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button className="w-full bg-blue-600 hover:bg-blue-700" onClick={handleSignup} disabled={loading || !email || !password}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                By signing up you agree to our terms of service.
              </p>
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="text-blue-600 hover:underline">Sign in</Link>
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
