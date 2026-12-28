window.FoondieStorage = (() => {
  const PREFIX = "foondie.";
  const read = (key, fallback) => {
    try {
      const value = localStorage.getItem(PREFIX + key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) {
      console.error("Could not read Foondie storage:", error);
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Could not save Foondie storage:", error);
      return false;
    }
  };
  const remove = (key) => localStorage.removeItem(PREFIX + key);

  const defaults = {
    targets: { calories: 2950, protein: 165, carbs: 405, fat: 75, preset: "Custom" },
    profile: { age: "", height: "", weight: "", sex: "Neutral estimate", activity: "Moderate", goal: "Maintenance" },
    customFoods: [],
    logs: {},
    theme: "light"
  };

  const getTargets = () => read("targets", defaults.targets);
  const setTargets = (value) => write("targets", value);
  const getProfile = () => read("profile", defaults.profile);
  const setProfile = (value) => write("profile", value);
  const getCustomFoods = () => read("customFoods", []);
  const setCustomFoods = (value) => write("customFoods", value);
  const getLog = (date) => read("logs", {})[date] || [];
  const getLogs = () => read("logs", {});
  const setLogs = (value) => write("logs", value);
  const setLog = (date, meals) => {
    const logs = getLogs();
    logs[date] = meals;
    setLogs(logs);
  };
  const getTheme = () => read("theme", "light");
  const setTheme = (value) => write("theme", value);
  const exportData = () => ({
    app: "Foondie",
    version: 1,
    exportedAt: new Date().toISOString(),
    targets: getTargets(),
    profile: getProfile(),
    customFoods: getCustomFoods(),
    logs: getLogs()
  });
  const importData = (data) => {
    if (!data || typeof data !== "object") throw new Error("Invalid Foondie backup.");
    if (data.targets) setTargets(data.targets);
    if (data.profile) setProfile(data.profile);
    if (Array.isArray(data.customFoods)) setCustomFoods(data.customFoods);
    if (data.logs && typeof data.logs === "object") setLogs(data.logs);
    return true;
  };
  const clearAll = () => {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(PREFIX)) remove(key.slice(PREFIX.length));
    });
  };

  return {
    read, write, remove, getTargets, setTargets, getProfile, setProfile,
    getCustomFoods, setCustomFoods, getLog, getLogs, setLogs, setLog,
    getTheme, setTheme, exportData, importData, clearAll
  };
})();
