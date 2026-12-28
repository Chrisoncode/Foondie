window.FoondieDatabase = (() => {
  let builtInFoods = [];
  let customFoods = [];
  let loadPromise = null;
  const fallbackFoods = [
    ["chicken-breast-cooked","Chicken breast, cooked","Protein","g",100,"100 g, cooked",165,31,0,3.6,"USDA-style cooked chicken breast reference",false],
    ["egg-large","Egg, large","Protein","piece",50,"1 large egg (approx. 50 g)",72,6.3,0.4,4.8,"USDA-style large egg reference",false],
    ["milk-2-percent","Milk, 2%","Protein","ml",100,"100 ml",50,3.3,4.8,2,"USDA-style reduced-fat milk reference",false],
    ["beans-cooked","Beans, cooked","Protein","g",100,"100 g, cooked",127,8.7,22.8,0.5,"USDA-style cooked bean reference",true],
    ["ndengu-cooked","Ndengu (green grams), cooked","Protein","g",100,"100 g, cooked",105,7,19.2,0.4,"Estimated mung bean reference",true],
    ["lentils-cooked","Lentils, cooked","Protein","g",100,"100 g, cooked",116,9,20.1,0.4,"USDA-style cooked lentil reference",false],
    ["peanuts","Peanuts, raw","Protein","g",100,"100 g, raw",567,25.8,16.1,49.2,"USDA-style raw peanut reference",false],
    ["tilapia-cooked","Fish (tilapia), cooked","Protein","g",100,"100 g, cooked",128,26.2,0,2.7,"USDA-style cooked tilapia reference",true],
    ["white-rice-cooked","White rice, cooked","Carbohydrates","g",100,"100 g, cooked",129,2.7,28.2,0.3,"USDA-style cooked rice reference",false],
    ["brown-rice-cooked","Brown rice, cooked","Carbohydrates","g",100,"100 g, cooked",123,2.7,25.6,1,"USDA-style cooked brown rice reference",false],
    ["ugali-prepared","Ugali, prepared","Carbohydrates","g",100,"100 g, prepared",112,2.4,24.2,0.4,"Estimated maize flour and water preparation",true],
    ["chapati","Chapati","Carbohydrates","piece",70,"1 medium chapati (approx. 70 g)",210,5.9,35.8,5.1,"Estimated Kenyan-style chapati reference",true],
    ["potato-cooked","Potatoes, cooked","Carbohydrates","g",100,"100 g, boiled",87,1.9,20.1,0.1,"USDA-style boiled potato reference",false],
    ["sweet-potato-cooked","Sweet potato, cooked","Carbohydrates","g",100,"100 g, baked",90,2,20.7,0.2,"USDA-style baked sweet potato reference",false],
    ["oats-dry","Oats, dry","Carbohydrates","g",100,"100 g, dry",389,16.9,66.3,6.9,"USDA-style dry rolled oats reference",false],
    ["banana-medium","Banana, medium","Fruit","piece",118,"1 medium banana (approx. 118 g)",105,1.3,27,0.4,"USDA-style medium banana reference",false],
    ["sukuma-wiki","Sukuma wiki","Vegetables","g",100,"100 g, raw/cooked reference",32,3,4.8,0.6,"Estimated kale reference",true],
    ["spinach","Spinach, raw","Vegetables","g",100,"100 g, raw",23,2.9,3.6,0.4,"USDA-style raw spinach reference",false],
    ["avocado","Avocado","Other","g",100,"100 g, edible portion",160,2,8.5,14.7,"USDA-style raw avocado reference",false],
    ["cooking-oil","Cooking oil","Other","ml",100,"100 ml",884,0,0,100,"USDA-style cooking oil reference",false],
    ["pasta-cooked","Pasta, cooked","Carbohydrates","g",100,"100 g, cooked",158,5.8,30.9,0.9,"USDA-style cooked pasta reference",false]
  ].map(([id,name,category,baseUnit,baseAmount,baseDescription,calories,protein,carbs,fat,source,estimated]) =>
    ({id,name,category,baseUnit,baseAmount,baseDescription,calories,protein,carbs,fat,source,estimated,custom:false}));

  async function load() {
    if (loadPromise) return loadPromise;
    loadPromise = fetch("./data/foods.json")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the food database.");
        return response.json();
      })
      .then((foods) => {
        builtInFoods = foods.map((food) => ({ ...food, custom: false }));
        return refreshCustom();
      })
      .catch((error) => {
        console.error(error);
        builtInFoods = fallbackFoods;
        return refreshCustom();
      });
    return loadPromise;
  }

  function refreshCustom() {
    customFoods = FoondieStorage.getCustomFoods().map((food) => ({ ...food, custom: true }));
  }

  function all() {
    refreshCustom();
    return [...builtInFoods, ...customFoods];
  }

  function search(query = "", category = "All") {
    const normalized = query.trim().toLowerCase();
    return all().filter((food) => {
      const matchesCategory = category === "All" || food.category === category;
      const matchesQuery = !normalized || food.name.toLowerCase().includes(normalized) || (food.category || "").toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }

  function getById(id) {
    return all().find((food) => food.id === id);
  }

  function saveCustom(food) {
    refreshCustom();
    const existingIndex = customFoods.findIndex((item) => item.id === food.id);
    const clean = { ...food, custom: true };
    const customStored = all().filter((item) => item.custom).map((item) => {
      const { custom, ...stored } = item;
      return stored;
    });
    if (existingIndex >= 0) customStored[existingIndex] = clean;
    else customStored.push(clean);
    const normalized = customStored.map((item) => {
      const { custom, ...stored } = item;
      return stored;
    });
    FoondieStorage.setCustomFoods(normalized);
    refreshCustom();
  }

  function deleteCustom(id) {
    const remaining = FoondieStorage.getCustomFoods().filter((food) => food.id !== id);
    FoondieStorage.setCustomFoods(remaining);
    refreshCustom();
  }

  function categories() {
    return ["All", ...Array.from(new Set(all().map((food) => food.category).filter(Boolean)))];
  }

  return { load, all, search, getById, saveCustom, deleteCustom, categories };
})();
