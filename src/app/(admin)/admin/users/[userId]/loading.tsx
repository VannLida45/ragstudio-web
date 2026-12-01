import { UserDetailSkeleton } from "@/features/users/components/user-detail-skeleton";

// Shown while one user's detail loads on the server.
export default function Loading() {
  return <UserDetailSkeleton />;
}
