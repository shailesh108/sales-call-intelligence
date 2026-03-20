"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function EmployeeCoachEmailButton({
  employeeId,
  email,
  enabled,
}: {
  employeeId: string;
  email: string | null;
  enabled: boolean;
}) {
  const qc = useQueryClient();

  const sendEmail = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/performance/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Send failed");
      }
      return json;
    },
    onSuccess: () => {
      toast.success("Email sent");
      void qc.invalidateQueries({ queryKey: ["admin-performance"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Button
      type="button"
      variant="outline"
      className="gap-2"
      disabled={!enabled || !email || sendEmail.isPending}
      onClick={() => sendEmail.mutate()}
      title={
        !email
          ? "This person has no email on file"
          : !enabled
            ? "Available when average score is low and there is at least one scored call"
            : "Send a coaching email"
      }
    >
      <Mail className="h-4 w-4" />
      Email coaching note
    </Button>
  );
}
