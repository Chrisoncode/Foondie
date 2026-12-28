(function () {
  const app = document.getElementById("app");
  const meals = ["Breakfast", "Lunch", "Afternoon snack", "Dinner", "Other"];
  const calc = window.FoondieCalculator;
  const storage = window.FoondieStorage;
  const database = window.FoondieDatabase;
  const charts = window.FoondieCharts;
  let route = "dashboard";
  let selectedDate = toISODate(new Date());
  let databaseCategory = "All";
  let databaseQuery = "";
  let addFoodId = null;
  let editCustomId = null;

  function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function fromISODate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function shiftDate(amount) {
    const date = fromISODate(selectedDate);
    date.setDate(date.getDate() + amount);
    selectedDate = toISODate(date);
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function formatNumber(value) {
    return calc.round(value || 0, 1).toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  function toast(message, error = false) {
    const region = document.getElementById("toastRegion");
    const item = document.createElement("div");
    item.className = "toast" + (error ? " error" : "");
    item.textContent = message;
    region.appendChild(item);
    setTimeout(() => item.remove(), 3000);
  }

  function normalizeDay(date) {
    const saved = storage.getLog(date);
    if (Array.isArray(saved) && saved.length) {
      const ids = new Set(saved.map((meal) => meal.name));
      meals.forEach((name) => {
        if (!ids.has(name)) saved.push({ id: "meal-" + name.toLowerCase().replaceAll(" ", "-"), name, entries: [] });
      });
      return saved;
    }
    return meals.map((name) => ({
      id: "meal-" + name.toLowerCase().replaceAll(" ", "-"),
      name,
      entries: []
    }));
  }

  function saveDay(dayMeals) {
    storage.setLog(selectedDate, dayMeals);
  }

  function resolveEntry(entry) {
    const food = entry.food || database.getById(entry.foodId);
    if (!food) return null;
    const nutrients = calc.calculateFood(food, entry.quantity, entry.unit);
    return { ...entry, food, nutrients };
  }

  function dayTotals(dayMeals) {
    const entries = dayMeals.flatMap((meal) => meal.entries || []).map(resolveEntry).filter(Boolean);
    return calc.sumFoods(entries);
  }

  function dateLabel(value) {
    return fromISODate(value).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  }

  function setActiveNavigation() {
    document.querySelectorAll(".nav-item[data-route], .mobile-nav-item[data-route]").forEach((item) => {
      item.classList.toggle("active", item.dataset.route === route);
    });
  }

  function navigate(nextRoute) {
    route = nextRoute;
    window.scrollTo({ top: 0, behavior: "smooth" });
    setActiveNavigation();
    render();
  }

  function summaryCard(label, key, icon, unit) {
    const totals = dayTotals(normalizeDay(selectedDate));
    const targets = storage.getTargets();
    const current = totals[key];
    const target = Number(targets[key]) || 0;
    const remaining = target - current;
    const percent = calc.percentage(current, target);
    return `
      <article class="summary-card">
        <div class="summary-card-head">
          <span class="summary-label">${label}</span>
          <span class="summary-icon ${key}">${icon}</span>
        </div>
        <div><span class="summary-value">${formatNumber(current)}</span> <span class="summary-target">/ ${formatNumber(target)} ${unit}</span></div>
        <div class="progress-track"><div class="progress-bar ${key}" style="width:${Math.min(percent, 100)}%"></div></div>
        <div class="summary-meta"><span>${Math.round(percent)}% achieved</span><span>${remaining >= 0 ? formatNumber(remaining) + " left" : formatNumber(Math.abs(remaining)) + " over"}</span></div>
      </article>`;
  }

  function renderDashboard() {
    const dayMeals = normalizeDay(selectedDate);
    const totals = dayTotals(dayMeals);
    app.innerHTML = `
      <section class="page-header">
        <div><h1>Today</h1><p>Your nutrition overview</p></div>
        <div class="date-controls">
          <button class="date-control date-arrow" type="button" data-action="previous-date" aria-label="Previous day">‹</button>
          <input class="date-control" id="dateSelector" type="date" value="${selectedDate}" aria-label="Food diary date">
          <button class="date-control date-arrow" type="button" data-action="next-date" aria-label="Next day">›</button>
        </div>
      </section>
      <section class="summary-grid">
        ${summaryCard("Calories", "calories", "●", "kcal")}
        ${summaryCard("Protein", "protein", "P", "g")}
        ${summaryCard("Carbohydrates", "carbs", "C", "g")}
        ${summaryCard("Fat", "fat", "F", "g")}
      </section>
      <section class="dashboard-grid">
        <article class="card">
          <div class="card-header"><h2>Daily food log</h2><button class="primary-button" type="button" data-route="add">+ Add food</button></div>
          ${dayMeals.map((meal) => renderMeal(meal, true)).join("")}
        </article>
        <aside class="card">
          <div class="card-header"><h2>Macro breakdown</h2></div>
          <div class="card-body">
            <div class="chart-wrap"><canvas id="macroChart" aria-label="Protein, carbohydrate and fat chart"></canvas></div>
            <div class="legend">
              <div class="legend-item"><span class="legend-dot" style="background:#3f8cff"></span><span class="legend-value">${formatNumber(totals.protein)} g</span><span class="legend-label">Protein</span></div>
              <div class="legend-item"><span class="legend-dot" style="background:#f6b63f"></span><span class="legend-value">${formatNumber(totals.carbs)} g</span><span class="legend-label">Carbs</span></div>
              <div class="legend-item"><span class="legend-dot" style="background:#ef6d79"></span><span class="legend-value">${formatNumber(totals.fat)} g</span><span class="legend-label">Fat</span></div>
            </div>
          </div>
        </aside>
      </section>`;
    requestAnimationFrame(() => charts.drawMacroDonut(document.getElementById("macroChart"), totals));
  }

  function renderMeal(meal, collapsible) {
    const entries = (meal.entries || []).map(resolveEntry).filter(Boolean);
    const totals = calc.sumFoods(entries);
    const contentId = "meal-" + meal.id;
    return `
      <section class="meal-section">
        <button class="meal-heading ${entries.length ? "open" : ""}" type="button" data-action="toggle-meal" data-meal="${escapeHTML(meal.id)}" aria-expanded="${entries.length ? "true" : "false"}">
          <span class="meal-heading-name">${escapeHTML(meal.name)}</span>
          <span class="meal-heading-kcal">${formatNumber(totals.calories)} kcal</span>
          ${collapsible ? '<span class="meal-expand">⌄</span>' : '<span></span>'}
        </button>
        <div class="meal-content ${entries.length ? "open" : ""}" id="${escapeHTML(contentId)}">
          ${entries.length ? entries.map((entry) => `
            <div class="food-row">
              <div><span class="food-name">${escapeHTML(entry.food.name)}</span><span class="food-source">${escapeHTML(entry.food.baseDescription || "")}</span></div>
              <input class="food-quantity" type="number" min="0" step="0.1" value="${escapeHTML(entry.quantity)}" data-action="quick-edit" data-entry="${escapeHTML(entry.id)}" aria-label="Quantity">
              <span>${formatNumber(entry.nutrients.calories)} kcal</span>
              <span>P ${formatNumber(entry.nutrients.protein)}</span>
              <span>C ${formatNumber(entry.nutrients.carbs)}</span>
              <span><button class="row-action remove" type="button" data-action="remove-entry" data-entry="${escapeHTML(entry.id)}" title="Remove">×</button></span>
            </div>`).join("") : '<div class="empty-meal">No foods added yet</div>'}
        </div>
      </section>`;
  }

  function renderDatabase() {
    const categories = database.categories();
    const foods = database.search(databaseQuery, databaseCategory);
    app.innerHTML = `
      <section class="page-header"><div><h1>Food Database</h1><p>Browse built-in and custom foods</p></div><button class="primary-button" type="button" data-route="add" data-custom="true">+ Custom food</button></section>
      <div class="search-toolbar"><input class="search-input" id="foodSearch" type="search" value="${escapeHTML(databaseQuery)}" placeholder="Search foods..." autocomplete="off"></div>
      <div class="category-pills">${categories.map((category) => `<button class="pill ${databaseCategory === category ? "active" : ""}" type="button" data-action="category" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("")}</div>
      <section class="food-grid">
        ${foods.length ? foods.map((food) => `
          <article class="food-card">
            <h3>${escapeHTML(food.name)}</h3>
            <div class="food-card-meta">${escapeHTML(food.category)} · ${escapeHTML(food.baseDescription || "")}</div>
            <span class="accuracy-badge ${food.custom ? "" : "built-in"}">${food.custom ? "Custom" : (food.estimated ? "Estimated" : "Reference")}</span>
            <div class="food-card-nutrients">
              <div class="nutrient-mini"><strong>${formatNumber(food.calories)}</strong><span>kcal</span></div>
              <div class="nutrient-mini"><strong>${formatNumber(food.protein)} g</strong><span>protein</span></div>
              <div class="nutrient-mini"><strong>${formatNumber(food.carbs)} g</strong><span>carbs</span></div>
              <div class="nutrient-mini"><strong>${formatNumber(food.fat)} g</strong><span>fat</span></div>
            </div>
            <div class="food-card-actions">
              <button class="primary-button" type="button" data-action="add-database-food" data-food="${escapeHTML(food.id)}">Add</button>
              ${food.custom ? `<button class="secondary-button" type="button" data-action="edit-custom" data-food="${escapeHTML(food.id)}">Edit</button><button class="danger-button" type="button" data-action="delete-custom" data-food="${escapeHTML(food.id)}">Delete</button>` : ""}
            </div>
          </article>`).join("") : '<div class="card card-body">No foods match your search.</div>'}
      </section>`;
  }

  function renderAdd() {
    if (editCustomId) return renderCustomForm(editCustomId);
    const foods = database.all();
    const selected = database.getById(addFoodId) || foods[0];
    if (!selected) {
      app.innerHTML = `<section class="page-header"><div><h1>Add Food</h1><p>The database is unavailable</p></div></section><div class="card card-body">No foods are available.</div>`;
      return;
    }
    app.innerHTML = `
      <section class="page-header"><div><h1>Add Food</h1><p>Calculate and add to your daily log</p></div><button class="secondary-button" type="button" data-route="database">Browse database</button></section>
      <div class="settings-grid">
        <article class="card"><div class="card-header"><h2>Choose food</h2></div><div class="card-body">
          <div class="form-grid">
            <div class="form-group full"><label class="form-label" for="addFoodSelect">Food</label><select class="form-control" id="addFoodSelect">${foods.map((food) => `<option value="${escapeHTML(food.id)}" ${food.id === selected.id ? "selected" : ""}>${escapeHTML(food.name)}${food.custom ? " (Custom)" : ""}</option>`).join("")}</select></div>
            <div class="form-group"><label class="form-label" for="quantityInput">Quantity</label><input class="form-control" id="quantityInput" type="number" min="0.1" step="0.1" value="100"><div class="field-error" id="quantityError"></div></div>
            <div class="form-group"><label class="form-label" for="unitSelect">Unit</label><select class="form-control" id="unitSelect"><option value="g">Grams (g)</option><option value="ml">Millilitres (ml)</option><option value="piece">Individual unit</option><option value="serving">Serving</option></select></div>
            <div class="form-group full"><label class="form-label" for="mealSelect">Meal</label><select class="form-control" id="mealSelect">${meals.map((meal) => `<option value="${escapeHTML(meal)}">${escapeHTML(meal)}</option>`).join("")}</select></div>
          </div>
        </div></article>
        <article class="card"><div class="card-header"><h2>Nutritional preview</h2></div><div class="card-body">
          <div class="preview-card"><strong id="previewName">${escapeHTML(selected.name)}</strong><div class="food-card-meta" id="previewSource">${escapeHTML(selected.source || "")}</div>
            <div class="preview-grid">
              <div class="preview-stat"><strong id="previewCalories">0</strong><span>kcal</span></div>
              <div class="preview-stat"><strong id="previewProtein">0 g</strong><span>protein</span></div>
              <div class="preview-stat"><strong id="previewCarbs">0 g</strong><span>carbs</span></div>
              <div class="preview-stat"><strong id="previewFat">0 g</strong><span>fat</span></div>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-top:14px"><button class="primary-button" type="button" id="saveFoodButton" style="flex:1">Add to diary</button><button class="secondary-button" type="button" data-route="add" data-custom="true">Create custom</button></div>
        </div></article>
      </div>`;
    const unitSelect = document.getElementById("unitSelect");
    if (selected.baseUnit === "piece") unitSelect.value = "piece";
    else if (selected.baseUnit === "ml") unitSelect.value = "ml";
    else unitSelect.value = "g";
    const quantityInput = document.getElementById("quantityInput");
    quantityInput.value = selected.baseUnit === "piece" ? "1" : String(selected.baseAmount || 100);
    updatePreview();
  }

  function renderCustomForm(foodId) {
    const food = foodId ? database.getById(foodId) : null;
    app.innerHTML = `
      <section class="page-header"><div><h1>${food ? "Edit Custom Food" : "Create Custom Food"}</h1><p>Values are for the defined serving size</p></div><button class="secondary-button" type="button" data-route="database">Back to database</button></section>
      <article class="card"><div class="card-header"><h2>Custom food details</h2></div><div class="card-body">
        <form id="customFoodForm" novalidate>
          <div class="form-grid">
            <div class="form-group full"><label class="form-label" for="customName">Food name</label><input class="form-control" id="customName" value="${escapeHTML(food?.name || "")}" required><div class="field-error" data-error="name"></div></div>
            <div class="form-group"><label class="form-label" for="customCategory">Category</label><select class="form-control" id="customCategory"><option ${food?.category === "Protein" ? "selected" : ""}>Protein</option><option ${food?.category === "Carbohydrates" ? "selected" : ""}>Carbohydrates</option><option ${food?.category === "Vegetables" ? "selected" : ""}>Vegetables</option><option ${food?.category === "Fruit" ? "selected" : ""}>Fruit</option><option ${food?.category === "Other" ? "selected" : ""}>Other</option></select></div>
            <div class="form-group"><label class="form-label" for="customDescription">Serving description</label><input class="form-control" id="customDescription" value="${escapeHTML(food?.baseDescription || "")}" placeholder="e.g. 1 bowl (250 g)"></div>
            <div class="form-group"><label class="form-label" for="customWeight">Serving weight (g or ml)</label><input class="form-control" id="customWeight" type="number" min="0.1" step="0.1" value="${escapeHTML(food?.baseAmount ?? "")}" required></div>
            <div class="form-group"><label class="form-label" for="customCalories">Calories (kcal)</label><input class="form-control nutrient-input" id="customCalories" type="number" min="0" step="0.1" value="${escapeHTML(food?.calories ?? "")}" required></div>
            <div class="form-group"><label class="form-label" for="customProtein">Protein (g)</label><input class="form-control nutrient-input" id="customProtein" type="number" min="0" step="0.1" value="${escapeHTML(food?.protein ?? "")}" required></div>
            <div class="form-group"><label class="form-label" for="customCarbs">Carbohydrates (g)</label><input class="form-control nutrient-input" id="customCarbs" type="number" min="0" step="0.1" value="${escapeHTML(food?.carbs ?? "")}" required></div>
            <div class="form-group"><label class="form-label" for="customFat">Fat (g)</label><input class="form-control nutrient-input" id="customFat" type="number" min="0" step="0.1" value="${escapeHTML(food?.fat ?? "")}" required></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:16px"><button class="primary-button" type="submit">${food ? "Save changes" : "Save custom food"}</button>${food ? '<button class="secondary-button" type="button" data-action="delete-custom" data-food="' + escapeHTML(food.id) + '">Delete</button>' : ""}</div>
        </form>
      </div></article>`;
  }

  function updatePreview() {
    const select = document.getElementById("addFoodSelect");
    if (!select) return;
    const food = database.getById(select.value);
    if (!food) return;
    const quantityInput = document.getElementById("quantityInput");
    const unitSelect = document.getElementById("unitSelect");
    const quantity = Number(quantityInput.value);
    const error = document.getElementById("quantityError");
    if (!Number.isFinite(quantity) || quantity < 0) {
      error.textContent = "Quantity must be zero or greater.";
      return;
    }
    error.textContent = "";
    const nutrients = calc.calculateFood(food, quantity, unitSelect.value);
    document.getElementById("previewName").textContent = food.name;
    document.getElementById("previewSource").textContent = food.source || food.baseDescription || "";
    document.getElementById("previewCalories").textContent = formatNumber(nutrients.calories);
    document.getElementById("previewProtein").textContent = formatNumber(nutrients.protein) + " g";
    document.getElementById("previewCarbs").textContent = formatNumber(nutrients.carbs) + " g";
    document.getElementById("previewFat").textContent = formatNumber(nutrients.fat) + " g";
  }

  function renderDiary() {
    const dayMeals = normalizeDay(selectedDate);
    app.innerHTML = `
      <section class="page-header"><div><h1>Food Diary</h1><p>Manage your meals and food entries</p></div><div class="date-controls"><button class="date-control date-arrow" type="button" data-action="previous-date">‹</button><input class="date-control" id="dateSelector" type="date" value="${selectedDate}"><button class="date-control date-arrow" type="button" data-action="next-date">›</button></div></section>
      <article class="card">
        ${dayMeals.map((meal) => `
          <section class="meal-section">
            <div class="meal-heading" style="grid-template-columns:1fr auto auto auto">
              <span class="meal-heading-name">${escapeHTML(meal.name)}</span>
              <button class="secondary-button" type="button" data-action="duplicate-meal" data-meal="${escapeHTML(meal.id)}">Duplicate</button>
              <button class="danger-button" type="button" data-action="delete-meal" data-meal="${escapeHTML(meal.id)}">Delete meal</button>
            </div>
            <div style="padding:0 18px 14px">
              ${(meal.entries || []).length ? meal.entries.map((entry) => {
                const resolved = resolveEntry(entry);
                if (!resolved) return "";
                return `<div class="food-row">
                  <div><span class="food-name">${escapeHTML(resolved.food.name)}</span><span class="food-source">${escapeHTML(resolved.food.baseDescription || "")}</span></div>
                  <input class="food-quantity" type="number" min="0" step="0.1" value="${escapeHTML(resolved.quantity)}" data-action="quick-edit" data-entry="${escapeHTML(resolved.id)}">
                  <select class="form-control" style="height:34px;padding:4px" data-action="move-entry" data-entry="${escapeHTML(resolved.id)}">${meals.map((name) => `<option ${name === meal.name ? "selected" : ""}>${escapeHTML(name)}</option>`).join("")}</select>
                  <span>${formatNumber(resolved.nutrients.calories)} kcal</span>
                  <span>P ${formatNumber(resolved.nutrients.protein)} / C ${formatNumber(resolved.nutrients.carbs)} / F ${formatNumber(resolved.nutrients.fat)}</span>
                  <span><button class="row-action remove" type="button" data-action="remove-entry" data-entry="${escapeHTML(resolved.id)}">×</button></span>
                </div>`;
              }).join("") : '<div class="empty-meal">No foods in this meal</div>'}
            </div>
          </section>`).join("")}
      </article>`;
  }

  function renderHistory() {
    const points = [];
    for (let offset = 13; offset >= 0; offset--) {
      const date = new Date(fromISODate(selectedDate));
      date.setDate(date.getDate() - offset);
      const iso = toISODate(date);
      const totals = dayTotals(normalizeDay(iso));
      points.push({ date: iso, label: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }), ...totals });
    }
    app.innerHTML = `
      <section class="page-header"><div><h1>Nutrition History</h1><p>Last 14 days ending ${escapeHTML(dateLabel(selectedDate))}</p></div><select class="form-control" id="historyMetric" style="width:auto"><option value="calories">Calories</option><option value="protein">Protein</option><option value="carbs">Carbohydrates</option><option value="fat">Fat</option></select></section>
      <article class="card"><div class="card-header"><h2>Daily nutrition</h2></div><div class="card-body"><div class="history-chart"><canvas id="historyChart" aria-label="14-day nutrition history"></canvas></div></div></article>
      <article class="card" style="margin-top:18px"><div class="card-header"><h2>Daily summary</h2></div><div class="table-scroll"><table class="history-table"><thead><tr><th>Date</th><th>Calories</th><th>Protein</th><th>Carbs</th><th>Fat</th></tr></thead><tbody>${points.map((point) => `<tr><td>${escapeHTML(point.label)}</td><td>${formatNumber(point.calories)} kcal</td><td>${formatNumber(point.protein)} g</td><td>${formatNumber(point.carbs)} g</td><td>${formatNumber(point.fat)} g</td></tr>`).join("")}</tbody></table></div></article>`;
    const draw = () => charts.drawLineChart(document.getElementById("historyChart"), points, document.getElementById("historyMetric").value);
    requestAnimationFrame(draw);
  }

  function renderSettings() {
    const targets = storage.getTargets();
    const profile = storage.getProfile();
    const estimate = calc.estimateTargets(profile);
    app.innerHTML = `
      <section class="page-header"><div><h1>Settings</h1><p>Manage targets and personal preferences</p></div></section>
      <div class="settings-grid">
        <article class="card"><div class="card-header"><h2>Daily nutrition targets</h2></div><div class="card-body">
          <div class="preset-grid">
            <button class="preset-button ${targets.preset === "Maintenance" ? "active" : ""}" type="button" data-preset="Maintenance">Maintenance</button>
            <button class="preset-button ${targets.preset === "Muscle gain" ? "active" : ""}" type="button" data-preset="Muscle gain">Muscle gain</button>
            <button class="preset-button ${targets.preset === "Fat loss" ? "active" : ""}" type="button" data-preset="Fat loss">Fat loss</button>
            <button class="preset-button ${targets.preset === "Custom" ? "active" : ""}" type="button" data-preset="Custom">Custom</button>
          </div>
          <form id="targetsForm" class="form-grid">
            <div class="form-group"><label class="form-label" for="targetCalories">Calories (kcal)</label><input class="form-control" id="targetCalories" type="number" min="0" step="1" value="${escapeHTML(targets.calories)}"></div>
            <div class="form-group"><label class="form-label" for="targetProtein">Protein (g)</label><input class="form-control" id="targetProtein" type="number" min="0" step="0.1" value="${escapeHTML(targets.protein)}"></div>
            <div class="form-group"><label class="form-label" for="targetCarbs">Carbohydrates (g)</label><input class="form-control" id="targetCarbs" type="number" min="0" step="0.1" value="${escapeHTML(targets.carbs)}"></div>
            <div class="form-group"><label class="form-label" for="targetFat">Fat (g)</label><input class="form-control" id="targetFat" type="number" min="0" step="0.1" value="${escapeHTML(targets.fat)}"></div>
            <div class="form-group full"><button class="primary-button" type="submit">Save targets</button></div>
          </form>
        </div></article>
        <article class="card"><div class="card-header"><h2>Profile</h2></div><div class="card-body">
          <form id="profileForm" class="form-grid">
            <div class="form-group"><label class="form-label" for="profileAge">Age</label><input class="form-control" id="profileAge" type="number" min="1" value="${escapeHTML(profile.age)}"></div>
            <div class="form-group"><label class="form-label" for="profileHeight">Height (cm)</label><input class="form-control" id="profileHeight" type="number" min="1" value="${escapeHTML(profile.height)}"></div>
            <div class="form-group"><label class="form-label" for="profileWeight">Weight (kg)</label><input class="form-control" id="profileWeight" type="number" min="1" step="0.1" value="${escapeHTML(profile.weight)}"></div>
            <div class="form-group"><label class="form-label" for="profileSex">Biological sex estimate</label><select class="form-control" id="profileSex"><option ${profile.sex === "Male" ? "selected" : ""}>Male</option><option ${profile.sex === "Female" ? "selected" : ""}>Female</option><option ${profile.sex !== "Male" && profile.sex !== "Female" ? "selected" : ""}>Neutral estimate</option></select></div>
            <div class="form-group"><label class="form-label" for="profileActivity">Activity level</label><select class="form-control" id="profileActivity"><option ${profile.activity === "Low" ? "selected" : ""}>Low</option><option ${profile.activity === "Moderate" ? "selected" : ""}>Moderate</option><option ${profile.activity === "High" ? "selected" : ""}>High</option></select></div>
            <div class="form-group full"><label class="form-label" for="profileGoal">Fitness goal</label><select class="form-control" id="profileGoal"><option ${profile.goal === "Maintenance" ? "selected" : ""}>Maintenance</option><option ${profile.goal === "Muscle gain" ? "selected" : ""}>Muscle gain</option><option ${profile.goal === "Fat loss" ? "selected" : ""}>Fat loss</option></select></div>
            <div class="estimate-card" id="profileEstimate">
              <h3>Suggested daily targets</h3>
              ${estimate ? `
                <p>Estimated from your profile using standard metabolic equations. This is a starting estimate, not medical advice.</p>
                <div class="estimate-values">
                  <div class="estimate-value"><strong>${formatNumber(estimate.calories)}</strong><span>kcal</span></div>
                  <div class="estimate-value"><strong>${formatNumber(estimate.protein)} g</strong><span>protein</span></div>
                  <div class="estimate-value"><strong>${formatNumber(estimate.carbs)} g</strong><span>carbs</span></div>
                  <div class="estimate-value"><strong>${formatNumber(estimate.fat)} g</strong><span>fat</span></div>
                </div>` : '<p>Add age, height and weight to calculate an estimate.</p>'}
            </div>
            <div class="form-group full"><button class="primary-button" type="submit">Save profile and apply estimate</button></div>
          </form>
        </div></article>
        <article class="card"><div class="card-header"><h2>Data & storage</h2></div><div class="card-body storage-actions">
          <button class="secondary-button" type="button" data-action="export">Export JSON backup</button>
          <label class="secondary-button" style="display:grid;place-items:center"><input id="importFile" type="file" accept=".json,application/json" hidden>Import JSON backup</label>
          <button class="danger-button" type="button" data-action="clear-data">Clear all data</button>
        </div></article>
      </div>`;
  }

  function readProfileForm() {
    const age = document.getElementById("profileAge")?.value || "";
    const height = document.getElementById("profileHeight")?.value || "";
    const weight = document.getElementById("profileWeight")?.value || "";
    const sex = document.getElementById("profileSex")?.value || "Neutral estimate";
    const activity = document.getElementById("profileActivity")?.value || "Moderate";
    const goal = document.getElementById("profileGoal")?.value || "Maintenance";
    return { age, height, weight, sex, activity, goal };
  }

  function updateProfileEstimate() {
    const estimateCard = document.getElementById("profileEstimate");
    if (!estimateCard) return;
    const estimate = calc.estimateTargets(readProfileForm());
    if (!estimate) {
      estimateCard.innerHTML = "<h3>Suggested daily targets</h3><p>Add age, height and weight to calculate an estimate.</p>";
      return;
    }
    estimateCard.innerHTML = `
      <h3>Suggested daily targets</h3>
      <p>Estimated from your profile using standard metabolic equations. This is a starting estimate, not medical advice.</p>
      <div class="estimate-values">
        <div class="estimate-value"><strong>${formatNumber(estimate.calories)}</strong><span>kcal</span></div>
        <div class="estimate-value"><strong>${formatNumber(estimate.protein)} g</strong><span>protein</span></div>
        <div class="estimate-value"><strong>${formatNumber(estimate.carbs)} g</strong><span>carbs</span></div>
        <div class="estimate-value"><strong>${formatNumber(estimate.fat)} g</strong><span>fat</span></div>
      </div>`;
  }

  function saveSelectedFood() {
    const foodSelect = document.getElementById("addFoodSelect");
    const quantityInput = document.getElementById("quantityInput");
    const unitSelect = document.getElementById("unitSelect");
    const mealSelect = document.getElementById("mealSelect");
    const quantity = Number(quantityInput.value);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      document.getElementById("quantityError").textContent = "Enter a quantity greater than zero.";
      return;
    }
    const food = database.getById(foodSelect.value);
    if (!food) {
      toast("The selected food could not be found.", true);
      return;
    }
    const dayMeals = normalizeDay(selectedDate);
    const meal = dayMeals.find((item) => item.name === mealSelect.value);
    const entry = {
      id: "entry-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      foodId: food.id,
      quantity,
      unit: unitSelect.value,
      nutrients: calc.calculateFood(food, quantity, unitSelect.value)
    };
    meal.entries.push(entry);
    saveDay(dayMeals);
    toast(`${food.name} added to ${meal.name}.`);
    navigate("dashboard");
  }

  function getEntryLocation(entryId) {
    const dayMeals = normalizeDay(selectedDate);
    for (const meal of dayMeals) {
      const index = (meal.entries || []).findIndex((entry) => entry.id === entryId);
      if (index >= 0) return { dayMeals, meal, index, entry: meal.entries[index] };
    }
    return null;
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(storage.exportData(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "foondie-backup-" + selectedDate + ".json";
    link.click();
    URL.revokeObjectURL(url);
    toast("Foondie backup exported.");
  }

  function render() {
    if (route === "dashboard") renderDashboard();
    if (route === "database") renderDatabase();
    if (route === "add") renderAdd();
    if (route === "diary") renderDiary();
    if (route === "history") renderHistory();
    if (route === "settings") renderSettings();
  }

  document.addEventListener("click", async (event) => {
    const routeButton = event.target.closest("[data-route]");
    if (routeButton) {
      if (routeButton.dataset.custom === "true") {
        editCustomId = null;
        addFoodId = null;
        route = "add";
        render();
        setActiveNavigation();
        if (routeButton.dataset.route === "add") setTimeout(() => renderCustomForm(null), 0);
        return;
      }
      if (routeButton.dataset.route === "add") {
        editCustomId = null;
      }
      navigate(routeButton.dataset.route);
      return;
    }

    const action = event.target.closest("[data-action]");
    if (!action) return;
    const actionName = action.dataset.action;

    if (actionName === "previous-date") shiftDate(-1);
    if (actionName === "next-date") shiftDate(1);
    if (actionName === "previous-date" || actionName === "next-date") render();

    if (actionName === "toggle-meal") {
      const heading = action;
      const content = heading.nextElementSibling;
      heading.classList.toggle("open");
      content.classList.toggle("open");
    }
    if (actionName === "category") {
      databaseCategory = action.dataset.category;
      renderDatabase();
    }
    if (actionName === "add-database-food") {
      addFoodId = action.dataset.food;
      editCustomId = null;
      navigate("add");
    }
    if (actionName === "edit-custom") {
      editCustomId = action.dataset.food;
      route = "add";
      render();
      setActiveNavigation();
    }
    if (actionName === "delete-custom") {
      const id = action.dataset.food;
      if (confirm("Delete this custom food? Existing diary entries are not removed.")) {
        database.deleteCustom(id);
        editCustomId = null;
        toast("Custom food deleted.");
        navigate("database");
      }
    }
    if (actionName === "remove-entry") {
      const location = getEntryLocation(action.dataset.entry);
      if (location) {
        location.meal.entries.splice(location.index, 1);
        saveDay(location.dayMeals);
        render();
        toast("Food removed.");
      }
    }
    if (actionName === "delete-meal") {
      if (confirm("Delete every item in this meal?")) {
        const dayMeals = normalizeDay(selectedDate);
        const meal = dayMeals.find((item) => item.id === action.dataset.meal);
        meal.entries = [];
        saveDay(dayMeals);
        render();
        toast("Meal cleared.");
      }
    }
    if (actionName === "duplicate-meal") {
      const dayMeals = normalizeDay(selectedDate);
      const source = dayMeals.find((item) => item.id === action.dataset.meal);
      const targetName = source.name === "Dinner" ? "Other" : (meals[meals.indexOf(source.name) + 1] || "Other");
      const target = dayMeals.find((item) => item.name === targetName);
      const copies = (source.entries || []).map((entry) => ({
        ...entry,
        id: "entry-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8)
      }));
      target.entries.push(...copies);
      saveDay(dayMeals);
      toast(`${source.name} duplicated to ${target.name}.`);
      render();
    }
    if (actionName === "export") exportData();
    if (actionName === "clear-data") {
      if (confirm("Clear all Foondie targets, profile, custom foods and diary entries?")) {
        storage.clearAll();
        editCustomId = null;
        toast("All application data cleared.");
        navigate("dashboard");
      }
    }
  });

  document.addEventListener("change", (event) => {
    if (["profileAge", "profileHeight", "profileWeight", "profileSex", "profileActivity", "profileGoal"].includes(event.target.id)) {
      updateProfileEstimate();
    }
    if (event.target.id === "dateSelector") {
      selectedDate = event.target.value || toISODate(new Date());
      render();
    }
    if (event.target.id === "addFoodSelect") {
      addFoodId = event.target.value;
      updatePreview();
    }
    if (event.target.id === "unitSelect" || event.target.id === "quantityInput") updatePreview();
    if (event.target.id === "historyMetric") {
      const selectedMetric = event.target.value;
      const points = [];
      for (let offset = 13; offset >= 0; offset--) {
        const date = new Date(fromISODate(selectedDate));
        date.setDate(date.getDate() - offset);
        const iso = toISODate(date);
        points.push({ date: iso, label: date.toLocaleDateString(), ...dayTotals(normalizeDay(iso)) });
      }
      charts.drawLineChart(document.getElementById("historyChart"), points, selectedMetric);
    }
    if (event.target.dataset.action === "quick-edit") {
      const quantity = Number(event.target.value);
      if (!Number.isFinite(quantity) || quantity < 0) {
        toast("Quantity cannot be negative.", true);
        event.target.value = "0";
        return;
      }
      const location = getEntryLocation(event.target.dataset.entry);
      if (location) {
        location.entry.quantity = quantity;
        const food = location.entry.food || database.getById(location.entry.foodId);
        location.entry.nutrients = calc.calculateFood(food, quantity, location.entry.unit);
        saveDay(location.dayMeals);
        render();
      }
    }
    if (event.target.dataset.action === "move-entry") {
      const location = getEntryLocation(event.target.dataset.entry);
      if (location) {
        const targetName = event.target.value;
        const target = location.dayMeals.find((meal) => meal.name === targetName);
        if (target && target !== location.meal) {
          location.meal.entries.splice(location.index, 1);
          target.entries.push(location.entry);
          saveDay(location.dayMeals);
          toast(`Moved to ${targetName}.`);
          render();
        }
      }
    }
    if (event.target.id === "importFile" && event.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          storage.importData(data);
          toast("Foondie backup imported.");
          navigate("dashboard");
        } catch (error) {
          toast(error.message || "The backup could not be imported.", true);
        }
      };
      reader.readAsText(event.target.files[0]);
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "foodSearch") {
      databaseQuery = event.target.value;
      renderDatabase();
      const input = document.getElementById("foodSearch");
      input.focus();
      input.setSelectionRange(databaseQuery.length, databaseQuery.length);
    }
    if (event.target.id === "quantityInput") updatePreview();
    if (["profileAge", "profileHeight", "profileWeight", "profileSex", "profileActivity", "profileGoal"].includes(event.target.id)) {
      updateProfileEstimate();
    }
  });

  document.addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.target.id === "customFoodForm") {
      const name = document.getElementById("customName").value.trim();
      const weight = Number(document.getElementById("customWeight").value);
      const calories = Number(document.getElementById("customCalories").value);
      const protein = Number(document.getElementById("customProtein").value);
      const carbs = Number(document.getElementById("customCarbs").value);
      const fat = Number(document.getElementById("customFat").value);
      const values = [weight, calories, protein, carbs, fat];
      if (!name) {
        toast("Enter a food name.", true);
        return;
      }
      if (values.some((value) => !Number.isFinite(value) || value < 0) || weight <= 0) {
        toast("Serving weight and nutrients must be zero or greater.", true);
        return;
      }
      const description = document.getElementById("customDescription").value.trim();
      const food = {
        id: editCustomId || "custom-" + Date.now(),
        name,
        category: document.getElementById("customCategory").value,
        baseUnit: "g",
        baseAmount: weight,
        baseDescription: description || `${weight} g serving`,
        calories,
        protein,
        carbs,
        fat,
        source: "User-entered custom food",
        estimated: true
      };
      database.saveCustom(food);
      toast(editCustomId ? "Custom food updated." : "Custom food created.");
      editCustomId = null;
      navigate("database");
    }
    if (event.target.id === "targetsForm") {
      const targets = {
        calories: Number(document.getElementById("targetCalories").value),
        protein: Number(document.getElementById("targetProtein").value),
        carbs: Number(document.getElementById("targetCarbs").value),
        fat: Number(document.getElementById("targetFat").value),
        preset: "Custom"
      };
      if (Object.values(targets).slice(0, 4).some((value) => !Number.isFinite(value) || value < 0)) {
        toast("Targets must be zero or greater.", true);
        return;
      }
      storage.setTargets(targets);
      toast("Nutrition targets saved.");
      renderSettings();
    }
    if (event.target.id === "profileForm") {
      const profile = readProfileForm();
      const profileValues = [profile.age, profile.height, profile.weight];
      if (profileValues.some((value) => !value || !Number.isFinite(Number(value)) || Number(value) <= 0)) {
        toast("Enter a valid age, height and weight to calculate targets.", true);
        return;
      }
      const estimate = calc.estimateTargets(profile);
      storage.setProfile(profile);
      storage.setTargets({ ...estimate, preset: profile.goal });
      toast("Profile saved and daily targets calculated.");
      renderSettings();
    }
  });

  document.addEventListener("click", (event) => {
    if (event.target.id === "saveFoodButton") saveSelectedFood();
    const preset = event.target.closest("[data-preset]");
    if (preset) {
      const name = preset.dataset.preset;
      if (name === "Custom") {
        const targets = { ...storage.getTargets(), preset: "Custom" };
        storage.setTargets(targets);
        renderSettings();
        toast("Custom targets selected.");
        return;
      }
      const profile = { ...storage.getProfile(), goal: name };
      const estimate = calc.estimateTargets(profile);
      if (!estimate) {
        storage.setProfile(profile);
        renderSettings();
        toast("Choose the goal, then enter profile details to calculate targets.", true);
        return;
      }
      storage.setProfile(profile);
      storage.setTargets({ ...estimate, preset: name });
      renderSettings();
      toast(name + " targets calculated from your profile.");
    }
  });

  document.getElementById("themeToggle").addEventListener("click", () => {
    const next = document.body.classList.toggle("dark") ? "dark" : "light";
    storage.setTheme(next);
  });

  window.addEventListener("resize", () => {
    if (route === "dashboard") {
      const canvas = document.getElementById("macroChart");
      if (canvas) charts.drawMacroDonut(canvas, dayTotals(normalizeDay(selectedDate)));
    }
  });

  database.load().finally(() => {
    if (storage.getTheme() === "dark") document.body.classList.add("dark");
    render();
  });
})();
