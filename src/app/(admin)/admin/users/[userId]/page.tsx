import { notFound } from "next/navigation";
import { USERS_SCREEN_COPY } from "@/constants/users";
import { ChatbotLoadError } from "@/features/chatbots/components/chatbot-load-error";
import { UserDetail } from "@/features/users/components/user-detail";
import { loadUserDetail } from "@/features/users/load";
import type { UserDetailData } from "@/features/users/types";
import { ApiError } from "@/lib/api";

export default async function Page({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  let detail: UserDetailData;
  try {
    detail = await loadUserDetail(userId, new Date());
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // 400: the id is not a UUID. 404: no such user.
    if (error.status === 404 || error.status === 400) notFound();
    return (
      <ChatbotLoadError
        errorCode={error.errorCode}
        status={error.status}
        title={USERS_SCREEN_COPY.detailLoadTitle}
        retryHref={`/admin/users/${userId}`}
      />
    );
  }

  return (
    <UserDetail
      detail={detail}
      serverTimeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
    />
  );
}
