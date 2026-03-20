import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";
import type { Profile } from "@/lib/auth/profile";

function formatJoined(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AssignedEmployeeCard({
  agentProfile,
  agentNameOnCall,
  uploaderProfile,
  linkProfileToPerformance = false,
}: {
  agentProfile: Profile;
  /** Display name stored on the call (may match transcript / recording label). */
  agentNameOnCall: string;
  /** When an admin uploaded on behalf of the employee, who uploaded. */
  uploaderProfile: Profile | null;
  /** Admin: link profile name to employee activity dashboard (employees only). */
  linkProfileToPerformance?: boolean;
}) {
  const isDelegated = uploaderProfile && uploaderProfile.id !== agentProfile.id;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Employee on this call
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Who handled this customer conversation in your team.
        </p>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Team member
          </p>
          <p className="font-medium text-foreground">
            {linkProfileToPerformance && agentProfile.role === "employee" ? (
              <Link
                href={employeeActivityHref(agentProfile.id)}
                className="text-primary underline-offset-2 hover:underline"
              >
                {agentProfile.full_name?.trim() || "—"}
              </Link>
            ) : (
              agentProfile.full_name?.trim() || "—"
            )}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Name on call
          </p>
          <p className="text-foreground">{agentNameOnCall}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Role
          </span>
          <Badge variant="secondary" className="capitalize">
            {agentProfile.role}
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Team member since
          </p>
          <p className="text-foreground">{formatJoined(agentProfile.created_at)}</p>
        </div>
        {isDelegated && uploaderProfile && (
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Uploaded by
            </p>
            <p className="mt-1 font-medium">
              {uploaderProfile.full_name?.trim() || "—"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
