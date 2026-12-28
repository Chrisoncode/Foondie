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

  return { round, calculateFood, sumFoods, percentage };
})();
