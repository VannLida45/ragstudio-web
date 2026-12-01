import { UsersListSkeleton } from "@/features/users/components/users-list-skeleton";

// Shown while the users list loads its first page on the server.
export default function Loading() {
  return <UsersListSkeleton />;
}
