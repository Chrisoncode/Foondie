window.FoondieCalculator = (() => {
  function round(value, digits = 1) {
    const factor = 10 ** digits;
    return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
  }

  function calculateFood(food, quantity, unit = "g") {
    if (!food || !Number.isFinite(Number(quantity)) || Number(quantity) < 0) {
      return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    }
    const baseAmount = Number(food.baseAmount) || 100;
    let grammlEquivalent = Number(quantity);
    if (unit === "piece") grammlEquivalent = Number(quantity) * baseAmount;
    if (unit === "serving") grammlEquivalent = Number(quantity) * baseAmount;
    const factor = grammlEquivalent / baseAmount;
    return {
      calories: (Number(food.calories) || 0) * factor,
      protein: (Number(food.protein) || 0) * factor,
      carbs: (Number(food.carbs) || 0) * factor,
      fat: (Number(food.fat) || 0) * factor
    };
  }

  function sumFoods(entries) {
    return (entries || []).reduce((totals, entry) => {
      const values = entry.nutrients || calculateFood(entry.food, entry.quantity, entry.unit);
      totals.calories += Number(values.calories) || 0;
      totals.protein += Number(values.protein) || 0;
      totals.carbs += Number(values.carbs) || 0;
      totals.fat += Number(values.fat) || 0;
      return totals;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }

  function percentage(current, target) {
    if (!Number(target) || Number(target) < 0) return 0;
    return (Number(current) / Number(target)) * 100;
  }

  function estimateTargets(profile) {
    const age = Number(profile.age);
    const height = Number(profile.height);
    const weight = Number(profile.weight);
    if (![age, height, weight].every((value) => Number.isFinite(value) && value > 0)) {
      return null;
    }

    let bmr;
    if (profile.sex === "Male") bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
    else if (profile.sex === "Female") bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161;
    else bmr = (10 * weight) + (6.25 * height) - (5 * age) - 78;

    const activityFactors = { Low: 1.2, Moderate: 1.55, High: 1.725 };
    const goalAdjustments = { Maintenance: 0, "Muscle gain": 300, "Fat loss": -400 };
    const maintenanceCalories = bmr * (activityFactors[profile.activity] || 1.55);
    let calories = maintenanceCalories + (goalAdjustments[profile.goal] ?? 0);
    calories = Math.round(Math.max(1200, calories));

    const proteinPerKg = profile.goal === "Maintenance" ? 1.6 : 1.8;
    const protein = Math.round(weight * proteinPerKg);
    const fat = Math.round((calories * 0.275) / 9);
    const carbs = Math.max(0, Math.round((calories - (protein * 4) - (fat * 9)) / 4));

    return { calories, protein, carbs, fat };
  }

  return { round, calculateFood, sumFoods, percentage, estimateTargets };
})();
