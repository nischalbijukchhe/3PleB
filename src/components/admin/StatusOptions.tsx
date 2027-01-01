import type { ContentStatus } from "@prisma/client";
import type { SessionUser } from "@/lib/auth";
import { nextStatuses } from "@/lib/workflow";

export function StatusOptions({
  current,
  user,
  publishPermission,
}: {
  current: ContentStatus;
  user: SessionUser;
  publishPermission: string;
}) {
  const options = [current, ...nextStatuses(current, user, publishPermission)];
  return (
    <select name="status" defaultValue={current}>
      {options.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  );
}
