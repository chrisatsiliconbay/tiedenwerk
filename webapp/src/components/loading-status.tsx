import { useTranslations } from "next-intl";

/** Announce a page load once, regardless of the number of placeholder rows. */
export function LoadingStatus() {
  const t = useTranslations("common");
  return <span role="status" className="sr-only">{t("loading")}</span>;
}
