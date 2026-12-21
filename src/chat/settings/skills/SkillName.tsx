import React from "react";
import { useSkills } from "../../hooks";

/** Name eines Skills als Seitentitel; folgt Umbenennungen sofort. */
export function SkillName({ skillId }: { skillId: string }) {
  const { skills } = useSkills();
  return <>{skills.find((skill) => skill.id === skillId)?.name}</>;
}
