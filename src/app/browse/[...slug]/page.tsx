import { redirect } from "next/navigation";

export default function LegacyBrowseRedirect() {
  redirect("/?workspace=1");
}
