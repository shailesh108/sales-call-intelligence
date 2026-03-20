"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function AddEmployeeForm() {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = (form.get("email") as string)?.trim().toLowerCase();
    const password = form.get("password") as string;
    const fullName = (form.get("fullName") as string)?.trim() ?? "";

    if (!email || !password || password.length < 8) {
      toast.error("Email and password (min 8 characters) required");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, fullName }),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Could not create user");
        return;
      }
      toast.success("Employee account created. They can sign in with this email.");
      (e.target as HTMLFormElement).reset();
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Add employee</CardTitle>
        <CardDescription>
          Create an account for someone on your team. Share the password securely
          and ask them to change it after they first sign in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void onSubmit(e)}>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Jordan Lee"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="empEmail">Work email</Label>
            <Input
              id="empEmail"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="jordan@company.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="empPassword">Temporary password</Label>
            <Input
              id="empPassword"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              placeholder="Min 8 characters"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating…" : "Create employee"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
