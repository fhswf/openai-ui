import React, { createContext, useReducer, useContext } from "react";
import reducer from "./reducer";
import action from "./action";
import { initApps } from "./initState";
import { useGlobal } from "../../context";
import { useTranslation } from "react-i18next";
import { splitFavoriteCustomGpts } from "../../utils/customGpts";

export const AppsContext = createContext(null);

const CUSTOM_GPTS_CATEGORY_ID = 3;
const FAVORITES_CATEGORY_ID = 4;

export function AppsProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initApps);
  const { options } = useGlobal();
  const { t } = useTranslation();
  const actions = action(state, dispatch);
  const customGpts = Array.isArray(options.general.customGpts)
    ? options.general.customGpts
    : [];
  const { favorites, others } = splitFavoriteCustomGpts(customGpts);
  const toApp = (customGpt, categoryId) => ({
    category: categoryId,
    title: customGpt.name || t("custom_gpt_default_name"),
    desc: "",
    content: customGpt.systemPrompt,
    role: "system",
    botStarts: customGpt.botStarts ?? false,
    id: customGpt.id,
    isCustomGpt: true,
    icon: customGpt.icon,
    color: customGpt.color,
  });
  // Favorites come first, then the built-in apps, then the other GPTs.
  const apps = [
    ...favorites.map((customGpt) => toApp(customGpt, FAVORITES_CATEGORY_ID)),
    ...state.apps,
    ...others.map((customGpt) => toApp(customGpt, CUSTOM_GPTS_CATEGORY_ID)),
  ];
  const category = [
    ...(favorites.length
      ? [
          {
            title: t("custom_gpt_favorites"),
            icon: "prompts",
            id: FAVORITES_CATEGORY_ID,
          },
        ]
      : []),
    ...state.category,
    ...(others.length
      ? [
          {
            title: t("custom_gpts"),
            icon: "prompts",
            id: CUSTOM_GPTS_CATEGORY_ID,
          },
        ]
      : []),
  ];
  return (
    <AppsContext.Provider
      value={{ ...state, apps, category, ...actions, dispatch }}
    >
      {children}
    </AppsContext.Provider>
  );
}

export const useApps = () => useContext(AppsContext);
