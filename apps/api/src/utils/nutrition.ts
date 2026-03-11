import type { GoalType } from "@prisma/client";

export const calculateMacroTargets = ({
  dailyCalories,
  goal
}: {
  dailyCalories?: number | null;
  goal?: GoalType | null;
}) => {
  if (!dailyCalories) {
    return {
      proteinTargetG: null,
      carbsTargetG: null,
      fatTargetG: null,
      stepsTarget: null
    };
  }

  const profileMap: Record<GoalType, { protein: number; carbs: number; fat: number; steps: number }> = {
    FAT_LOSS: { protein: 0.3, carbs: 0.38, fat: 0.25, steps: 9000 },
    MUSCLE_GAIN: { protein: 0.28, carbs: 0.45, fat: 0.22, steps: 7000 },
    MAINTENANCE: { protein: 0.25, carbs: 0.45, fat: 0.25, steps: 8000 }
  };

  const split = profileMap[goal ?? "MAINTENANCE"];

  return {
    proteinTargetG: Math.round((dailyCalories * split.protein) / 4),
    carbsTargetG: Math.round((dailyCalories * split.carbs) / 4),
    fatTargetG: Math.round((dailyCalories * split.fat) / 9),
    stepsTarget: split.steps
  };
};
