
// =================================
// SaveBite - Common JavaScript
// =================================

// Meal Ideas - Sample Recipes

const recipes = [
    {
        name: "Spinach Omelette",
        image: "https://images.unsplash.com/photo-1510693206972-df098062cb71?w=600&auto=format&fit=crop",
        description: "A quick and healthy meal using spinach and eggs.",
        ingredients: [
            "Spinach",
            "Eggs",
            "Milk",
            "Salt and pepper"
        ],
        instructions: "Whisk the eggs with milk. Cook the spinach in a pan. Add the egg mixture and cook until fully set."
    },
    {
        name: "Tomato Pasta",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600&auto=format&fit=crop",
        description: "A simple and tasty pasta dish using fresh tomatoes.",
        ingredients: [
            "Tomatoes",
            "Pasta",
            "Garlic",
            "Olive oil"
        ],
        instructions: "Boil the pasta. Cook chopped tomatoes and garlic in olive oil. Mix with the cooked pasta and serve."
    },
    {
        name: "Vegetable Fried Rice",
        image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&auto=format&fit=crop",
        description: "A tasty way to use your leftover vegetables.",
        ingredients: [
            "Rice",
            "Carrots",
            "Peas",
            "Eggs",
            "Soy sauce"
        ],
        instructions: "Cook the rice. Stir-fry the vegetables and eggs until cooked. Add the rice and soy sauce, then mix thoroughly."
    }
];

// Display Meal Ideas

async function displayRecipes() {

    const recipeContainer = document.getElementById("recipes");

    if (!recipeContainer) {
        return;
    }

    recipeContainer.innerHTML = "";

    const items = await getData('/api/inventory');
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    const normalize = value => value.toLowerCase().trim().replace(/tomatoes/g,'tomato').replace(/carrots/g,'carrot').replace(/eggs/g,'egg').replace(/peas/g,'pea');
    const available = items.filter(item => item.expiry >= today);
    const matches = (ingredient,item) => normalize(ingredient) === normalize(item.name);
    const ranked = recipes.map(recipe => ({...recipe, matched: recipe.ingredients.filter(i => available.some(item => matches(i,item))), earliest: available.filter(item => recipe.ingredients.some(i => matches(i,item))).map(item => item.expiry).sort()[0]})).filter(r => r.matched.length).sort((a,b) => a.earliest.localeCompare(b.earliest) || b.matched.length-a.matched.length);
    if (!ranked.length) recipeContainer.textContent = 'No matching recipes yet. Add food to your inventory.';
    ranked.forEach((recipe, index) => {

        const card = document.createElement("article");

        card.className = "recipe-card";

        card.innerHTML = `
            <img
                src="${recipe.image}"
                alt="${recipe.name}"
                class="recipe-image"
            >

            <div class="recipe-content">

                <h3>${recipe.name}</h3>

                <p>${recipe.description}</p>

                <div class="ingredients">

                    <strong>Ingredients (${recipe.matched.length}/${recipe.ingredients.length} available):</strong>

                    <ul>
                        ${recipe.ingredients.map(
                            item => `<li>${item} — ${recipe.matched.includes(item) ? "Available" : "Not in inventory"}</li>`
                        ).join("")}
                    </ul>

                </div>

                <button
                    class="button recipe-button"
                    data-index="${index}">
                    View recipe
                </button>

                <div
                    class="recipe-instructions hidden"
                    id="recipe-${index}">

                    <strong>Cooking instructions:</strong>

                    <p>${recipe.instructions}</p>

                </div>

            </div>
        `;

        recipeContainer.appendChild(card);
    });

    document.querySelectorAll(".recipe-button")
        .forEach(button => {

            button.addEventListener("click", function () {

                const index = this.dataset.index;

                const instructions = document.getElementById(
                    "recipe-" + index
                );

                instructions.classList.toggle("hidden");

                if (instructions.classList.contains("hidden")) {
                    this.textContent = "View recipe";
                } else {
                    this.textContent = "Hide recipe";
                }

            });

        });
}


// =================================
// Waste Totals - Sample Data
// =================================

let wasteData = {used:0,wasted:0};
let monthlyData = [];
let foodHistory = [];

async function getData(url) {
    const response = await fetch(url, {cache:'no-store'});
    if (response.status === 401) location.assign('/signin.html');
    if (!response.ok) throw new Error('Unable to load data');
    return response.json();
}

// Display Waste Statistics

async function displayWasteTotals() {

    const totalElement = document.getElementById("total");

    if (!totalElement) {
        return;
    }

    const records = await getData('/api/waste');
    for (const item of records) wasteData[item.status] += item.quantity;
    foodHistory = records.slice(0,20).map(item => ({name:item.name,quantity:item.quantity,status:item.status === 'used' ? 'Used' : 'Wasted',date:item.recorded_at.slice(0,10)}));
    const now = new Date();
    for (let offset=4; offset>=0; offset--) {
        const month = new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-offset,1));
        const key = month.toISOString().slice(0,7);
        monthlyData.push({month:month.toLocaleString('en-GB',{month:'short',timeZone:'UTC'}),waste:records.filter(r=>r.status==='wasted' && r.recorded_at.startsWith(key)).reduce((sum,r)=>sum+r.quantity,0)});
    }
    const used = wasteData.used;

    const wasted = wasteData.wasted;

    const total = used + wasted;

    const wasteRate = total > 0
        ? Math.round((wasted / total) * 100)
        : 0;

    const usedRate = total > 0
        ? (used / total) * 100
        : 0;

    document.getElementById("total").textContent = total;

    document.getElementById("used").textContent = used;

    document.getElementById("wasted").textContent = wasted;

    document.getElementById("rate").textContent =
        wasteRate + "%";

    document.getElementById("chart-total").textContent =
        total;

    // Donut Chart

    const donut = document.getElementById("donut");

    donut.style.background = total > 0
        ? `conic-gradient(
            #174735 0% ${usedRate}%,
            #9ccddd ${usedRate}% 100%
          )`
        : "#d6e1d5";

    displayBarChart();

    displayHistory();
}


// Monthly Bar Chart

function displayBarChart() {

    const chart = document.getElementById("bar-chart");

    if (!chart) {
        return;
    }

    chart.innerHTML = "";

    const maximum = Math.max(
        1,
        ...monthlyData.map(item => item.waste)
    );

    monthlyData.forEach(item => {

        const height = (item.waste / maximum) * 75;

        const column = document.createElement("div");

        column.className = "bar-column";

        column.innerHTML = `
            <span class="bar-value">
                ${item.waste}
            </span>

            <div
                class="bar"
                style="height: ${height}%">
            </div>

            <span class="bar-label">
                ${item.month}
            </span>
        `;

        chart.appendChild(column);
    });
}


// Recent Activity Table

function displayHistory() {

    const history = document.getElementById("history");

    if (!history) {
        return;
    }

    history.innerHTML = "";

    foodHistory.forEach(item => {

        const row = document.createElement("tr");

        const statusClass = item.status === "Used"
            ? "status-used"
            : "status-wasted";

        for (const value of [item.name,item.quantity,item.status,item.date]) {
            const cell = document.createElement('td');
            cell.textContent = value;
            if (value === item.status) cell.className = statusClass;
            row.append(cell);
        }

        history.appendChild(row);
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const showError = error => {
        const message = document.createElement('p');
        message.setAttribute('role','alert');
        message.textContent = 'Could not load data. Please refresh or sign in again.';
        document.querySelector('main').prepend(message);
    };
    displayRecipes().catch(showError);
    displayWasteTotals().catch(showError);
});
