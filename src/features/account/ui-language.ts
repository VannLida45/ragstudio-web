import { getSignedInUser } from "@/auth";
import { isAuthDemo } from "@/features/auth-demo/config";
import { toLocale, type Locale } from "@/i18n/locales";
import { ApiError } from "@/lib/api";
import { getMyAccount } from "@/services/account.service";

/**
 * The UI language saved on my account, or undefined when nobody is signed in
 * or the account cannot be loaded. `getMyAccount` is cached per request, so
 * this adds no API call when the layout already loads the account.
 */
export async function getSavedUiLanguage(): Promise<Locale | undefined> {
  if (isAuthDemo || !(await getSignedInUser())) return undefined;
  try {
    const account = await getMyAccount();
    return account.language ? toLocale(account.language) : undefined;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return undefined;
  }
}
