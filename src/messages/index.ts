// UI text for each language.
// Each area has its own file: messages/<locale>/<namespace>.json.
// English is the source. A key missing in Khmer or Korean shows the English text.
import type { Locale } from "@/i18n/locales";

// The sidebar ("layout"), the dashboard ("analytics") and the owner pages are
// translated. Admin and guest pages are English only for now.
import account from "./en/account.json";
import analytics from "./en/analytics.json";
import appeals from "./en/appeals.json";
import channels from "./en/channels.json";
import chatbots from "./en/chatbots.json";
import common from "./en/common.json";
import configuration from "./en/configuration.json";
import knowledgeBase from "./en/knowledgeBase.json";
import layout from "./en/layout.json";
import playground from "./en/playground.json";

const en = {
  account,
  analytics,
  appeals,
  channels,
  chatbots,
  common,
  configuration,
  knowledgeBase,
  layout,
  playground,
};

/** Shape of all UI text. English decides which keys exist. */
export type Messages = typeof en;

const NAMESPACES = Object.keys(en) as (keyof Messages)[];

type Tree = { [key: string]: string | Tree };

/** Copies `extra` over `base`, key by key, so missing keys keep the base text. */
function merge(base: Tree, extra: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const current = out[key];
    out[key] =
      typeof value === "object" && typeof current === "object"
        ? merge(current, value)
        : value;
  }
  return out;
}

/** All UI text for one language, with English filling any gaps. */
export async function loadMessages(locale: Locale): Promise<Messages> {
  if (locale === "en") return en;

  const files = await Promise.all(
    NAMESPACES.map(
      (ns) =>
        import(`./${locale}/${ns}.json`).then(
          (file: { default: Tree }) => file.default,
        ) as Promise<Tree>,
    ),
  );

  const result: Tree = {};
  NAMESPACES.forEach((ns, i) => {
    result[ns] = merge(en[ns] as Tree, files[i]);
  });
  return result as Messages;
}
