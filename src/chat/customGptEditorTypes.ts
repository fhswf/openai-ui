import type { CustomGpt } from "./context/types";
import type { useCustomGpts } from "./hooks/useCustomGpts";

/** The actions come straight from the hook, so their types stay in sync. */
export type CustomGptActions = ReturnType<typeof useCustomGpts>;

/** Props shared by all fields of the GPT editor. */
export interface CustomGptFieldProps {
  customGpt: CustomGpt;
  updateCustomGpt: CustomGptActions["updateCustomGpt"];
}
