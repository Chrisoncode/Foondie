# Foondie - Know What You Eat

Foondie is a responsive, browser-based food and macronutrient tracking application. It uses no framework or build step and stores diary data, custom foods, targets and profile settings in browser LocalStorage.

## Features

- Daily calorie, protein, carbohydrate and fat summaries
- Meal sections for breakfast, lunch, afternoon snack, dinner and other
- Date navigation and 14-day nutrition history
- Searchable built-in and custom food database
- Gram, millilitre, individual-unit and serving calculations
- Custom food creation, editing and deletion
- Editable manual daily targets and preset target profiles
- Profile-based calorie and macronutrient estimates
- JSON import and export
- Responsive desktop, tablet and mobile interfaces
- Canvas-based macro and historical charts with no external runtime dependency

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- LocalStorage
- JSON food data
- Canvas charts

## Running locally

Because the application loads `data/foods.json`, use a small local web server rather than opening `index.html` through `file://`:

```powershell
cd C:\Users\C\Desktop\Foondie
python -m http.server 8080
```

Then visit `http://localhost:8080`.

If Python is unavailable, use VS Code Live Server or another static server.

## GitHub Pages deployment

1. Create a GitHub repository named `Foondie`.
2. From this project directory, run:

```bash
git init
git add .
git commit -m "Initial Foondie application"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/Foondie.git
git push -u origin main
```

3. Open the repository on GitHub.
4. Go to **Settings** > **Pages**.
5. Under **Build and deployment**, select **Deploy from a branch**.
6. Select the `main` branch and `/ (root)` folder, then save.
7. Wait for GitHub Pages to publish the site, then open the URL shown on the Pages settings page.

The project uses relative paths and should work from a GitHub Pages subdirectory.

## Screenshots

Add screenshots of the dashboard, food database and mobile layout here after publication.

## Data accuracy

Profile calorie suggestions use a standard basal-metabolic estimate, an activity factor and a goal adjustment. Protein, carbohydrate and fat targets are then calculated from body weight and calorie allocation. These suggestions are clearly labelled as estimates and are not medical or nutritional prescriptions.

Built-in entries are based on commonly available USDA-style food references where indicated. Entries marked **Estimated** use estimate or representative preparation references and must not be treated as verified values for a particular product or recipe. Kenyan and East African entries are especially variable: raw, cooked and prepared entries are kept separate. Users can create or edit custom entries for exact labels or recipes.

Calculations use stored values, and final values are displayed to one decimal place. Calorie values are not derived from rounded macro totals.

## Project structure

```text
Foondie/
├── index.html
├── README.md
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── calculator.js
│   │   ├── charts.js
│   │   ├── database.js
│   │   └── storage.js
│   └── images/
├── data/
│   └── foods.json
└── .gitignore
```

## Future development roadmap

- Fibre, sodium and micronutrient fields
- Recipe and saved-meal support
- Barcode and label scanning
- Cloud sync and optional accounts
- AI-assisted food recognition
