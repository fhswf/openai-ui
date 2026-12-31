import React from "react";
import { Box } from "@chakra-ui/react";
import type { IconType } from "react-icons";
import {
  LuBookOpen,
  LuCode,
  LuFlaskConical,
  LuGlobe,
  LuGraduationCap,
  LuMessageCircle,
  LuPenLine,
  LuSparkles,
} from "react-icons/lu";
import type { CustomGpt } from "./context/types";
import { resolveCustomGptAppearance } from "./utils/customGptAppearance";
import type { CustomGptIconKey } from "./utils/customGptAppearance";

/** Maps every stored icon key to the icon component that is shown. */
const CUSTOM_GPT_ICON_COMPONENTS = new Map<CustomGptIconKey, IconType>([
  ["sparkles", LuSparkles],
  ["book", LuBookOpen],
  ["graduation", LuGraduationCap],
  ["code", LuCode],
  ["pen", LuPenLine],
  ["flask", LuFlaskConical],
  ["globe", LuGlobe],
  ["message", LuMessageCircle],
]);

/** The icon component for a key; falls back to the sparkles icon. */
export function getCustomGptIconComponent(key: CustomGptIconKey): IconType {
  return CUSTOM_GPT_ICON_COMPONENTS.get(key) ?? LuSparkles;
}

type TileSize = "sm" | "md" | "lg" | "xl";

interface CustomGptIconProps {
  customGpt: Pick<CustomGpt, "icon" | "color">;
  size?: TileSize;
}

interface TileLook {
  box: string;
  icon: number;
  radius: string;
}

const SMALL_TILE: TileLook = { box: "5", icon: 12, radius: "md" };

const TILE_LOOKS = new Map<TileSize, TileLook>([
  ["sm", SMALL_TILE],
  ["md", { box: "7", icon: 16, radius: "md" }],
  ["lg", { box: "10", icon: 20, radius: "lg" }],
  ["xl", { box: "16", icon: 32, radius: "2xl" }],
]);

/** Small colored tile with the GPT's icon; decorative for screen readers. */
export function CustomGptIcon({ customGpt, size = "sm" }: CustomGptIconProps) {
  const { icon, color } = resolveCustomGptAppearance(customGpt);
  const Icon = getCustomGptIconComponent(icon);
  const tile = TILE_LOOKS.get(size) ?? SMALL_TILE;
  return (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      boxSize={tile.box}
      borderRadius={tile.radius}
      bg={`${color}.subtle`}
      color={`${color}.fg`}
      aria-hidden="true"
      data-testid="CustomGptIcon"
    >
      <Icon size={tile.icon} />
    </Box>
  );
}
