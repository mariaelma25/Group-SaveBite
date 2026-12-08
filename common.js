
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

function displayRecipes() {

    const recipeContainer = document.getElementById("recipes");

    if (!recipeContainer) {
        return;
    }

    recipeContainer.innerHTML = "";

    recipes.forEach((recipe, index) => {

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

                    <strong>Ingredients:</strong>

                    <ul>
                        ${recipe.ingredients.map(
                            item => `<li>${item}</li>`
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

const wasteData = {
    used: 18,
    wasted: 6
};

const monthlyData = [
    { month: "Aug", waste: 3 },
    { month: "Sep", waste: 4 },
    { month: "Oct", waste: 5 },
    { month: "Nov", waste: 6 },
    { month: "Dec", waste: 6 }
];

const foodHistory = [
    {
        name: "Spinach",
        quantity: 3,
        status: "Used",
        date: "08 Dec 2026"
    },
    {
        name: "Milk",
        quantity: 6,
        status: "Wasted",
        date: "07 Dec 2026"
    },
    {
        name: "Tomatoes",
        quantity: 15,
        status: "Used",
        date: "06 Dec 2026"
    }
];


// Display Waste Statistics

function displayWasteTotals() {

    const totalElement = document.getElementById("total");

    if (!totalElement) {
        return;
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

        row.innerHTML = `
            <td>${item.name}</td>

            <td>${item.quantity}</td>

            <td>
                <span class="${statusClass}">
                    ${item.status}
                </span>
            </td>

            <td>${item.date}</td>
        `;

        history.appendChild(row);
    });
}


// =================================
// Sign Out Page - Demo
// =================================

function setupSignout() {

    const signoutButton = document.getElementById(
        "confirm-signout"
    );

    if (!signoutButton) {
        return;
    }

    signoutButton.addEventListener("click", function () {

        const message = document.getElementById(
            "signout-message"
        );

        message.textContent =
            "You have signed out successfully (demo).";

        this.disabled = true;

        this.textContent = "Signed out";

    });
}


// =================================
// Run Functions When Page Loads
// =================================

document.addEventListener("DOMContentLoaded", function () {

    displayRecipes();

    displayWasteTotals();

    setupSignout();

});
