export const round = (value: number) => Math.round(value * 100) / 100;

export const calculateBmi = (weightKg?: number | null, heightCm?: number | null) => {
  if (!weightKg || !heightCm) {
    return null;
  }

  const heightMeters = heightCm / 100;
  return round(weightKg / (heightMeters * heightMeters));
};

export const calculateWaterTargetMl = (weightKg?: number | null) => {
  if (!weightKg) {
    return null;
  }

  return Math.round(weightKg * 35);
};

export const calculateDailyCalories = ({
  activityLevel,
  age,
  gender,
  goal,
  heightCm,
  weightKg
}: {
  activityLevel?: string | null;
  age?: number | null;
  gender?: string | null;
  goal?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
}) => {
  if (!activityLevel || !age || !gender || !heightCm || !weightKg) {
    return null;
  }

  const baseBmr =
    gender.toLowerCase() === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  const activityFactorMap: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9
  };

  const maintenance = baseBmr * (activityFactorMap[activityLevel] ?? 1.2);

  if (goal === "FAT_LOSS") {
    return Math.round(maintenance - 400);
  }

  if (goal === "MUSCLE_GAIN") {
    return Math.round(maintenance + 250);
  }

  return Math.round(maintenance);
};
