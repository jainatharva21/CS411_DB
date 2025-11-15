// ---------------- Mock data (replace with DB-backed API later) -------------
const mockProducts = [
    {
        id: 1,
        name: "Organic Granola",
        img: "https://via.placeholder.com/80",
        ingredients: ["Oats", "Honey", "Almonds"],
        score: 75,
        risks: { sugar: 40, additives: 10, allergens: 60 }
    },
    {
        id: 2,
        name: "Protein Bar",
        img: "https://via.placeholder.com/80",
        ingredients: ["Whey Protein", "Peanuts", "Cocoa"],
        score: 60,
        risks: { sugar: 55, additives: 35, allergens: 80 }
    },
    {
        id: 3,
        name: "Sparkling Water Lime",
        img: "https://via.placeholder.com/80",
        ingredients: ["Carbonated Water", "Natural Flavour"],
        score: 90,
        risks: { sugar: 0, additives: 15, allergens: 5 }
    }
];

let recentHistory = [];
let favourites = [];
let selectedProduct = mockProducts[0];
let currentUser = null; // set after login

// Mock user storage (replace with backend later)
// Using localStorage to persist users across page refreshes
function getStoredUsers() {
    const stored = localStorage.getItem('ecolens_users');
    return stored ? JSON.parse(stored) : [];
}

function saveUser(user) {
    const users = getStoredUsers();
    users.push(user);
    localStorage.setItem('ecolens_users', JSON.stringify(users));
}

function findUserByEmail(email) {
    const users = getStoredUsers();
    return users.find(u => u.email === email);
}

function findUserById(userId) {
    const users = getStoredUsers();
    return users.find(u => u.user_id === userId);
}

// Wait for DOM
document.addEventListener("DOMContentLoaded", () => {
    setupLoginScreen();  // handles both login and registration forms
    setupNavigation();
    setupHomeSearch();
    setupDetails();
    setupProfile();
    setupLogout();
    renderRecommendations();
    selectProduct(selectedProduct);
    addToRecent(selectedProduct);
});

// ---------------- LOGIN SCREEN (Login & Registration) ----------------
function setupLoginScreen() {
    // Toggle between login and register forms
    const showRegisterLink = document.getElementById("show-register-link");
    const showLoginLink = document.getElementById("show-login-link");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    showRegisterLink.addEventListener("click", (e) => {
        e.preventDefault();
        loginForm.classList.add("hidden");
        registerForm.classList.remove("hidden");
    });

    showLoginLink.addEventListener("click", (e) => {
        e.preventDefault();
        registerForm.classList.add("hidden");
        loginForm.classList.remove("hidden");
    });

    // Setup login handler
    setupLogin();
    // Setup registration handler
    setupRegistration();
}

// ---------------- LOGIN ----------------
function setupLogin() {
    const loginBtn = document.getElementById("login-btn");

    loginBtn.addEventListener("click", () => {
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value.trim();

        if (!email || !password) {
            alert("Please enter both email and password.");
            return;
        }

        // ********** SPRING BOOT AUTH INTEGRATION (replace this block) **********
        //
        // Example REST endpoint:
        //
        //  @PostMapping("/api/auth/login")
        //  public UserDto login(@RequestBody LoginRequest req) { ... }
        //
        // Front-end:
        //
        //  fetch("/api/auth/login", {
        //      method: "POST",
        //      headers: { "Content-Type": "application/json" },
        //      body: JSON.stringify({ email, password })
        //  })
        //  .then(res => {
        //      if (!res.ok) throw new Error("Invalid credentials");
        //      return res.json();
        //  })
        //  .then(user => onLoginSuccess(user))
        //  .catch(err => alert(err.message));
        //
        
        // Mock login: check if user exists in stored users
        const storedUser = findUserByEmail(email);
        if (storedUser) {
            // Verify password (in real app, this would be hashed and verified server-side)
            if (storedUser.password === password) {
                const mockUser = {
                    user_id: storedUser.user_id,
                    email: storedUser.email,
                    name: storedUser.user_id || email.split("@")[0] || "User",
                    created_at: storedUser.created_at
                };
                onLoginSuccess(mockUser);
            } else {
                alert("Invalid email or password.");
            }
        } else {
            // For backward compatibility: allow login with any email/password if not registered
            const mockUser = {
                email,
                name: email.split("@")[0] || "User"
            };
            onLoginSuccess(mockUser);
        }
    });
}

// ---------------- REGISTRATION ----------------
function setupRegistration() {
    const registerBtn = document.getElementById("register-btn");

    registerBtn.addEventListener("click", () => {
        const userId = document.getElementById("register-user-id").value.trim();
        const email = document.getElementById("register-email").value.trim();
        const password = document.getElementById("register-password").value.trim();

        // Validation
        if (!userId || !email || !password) {
            alert("Please fill in all fields.");
            return;
        }

        // Check if user_id already exists
        if (findUserById(userId)) {
            alert("User ID already exists. Please choose a different one.");
            return;
        }

        // Check if email already exists
        if (findUserByEmail(email)) {
            alert("Email already registered. Please use a different email or log in.");
            return;
        }

        // ********** SPRING BOOT REGISTRATION INTEGRATION (replace this block) **********
        //
        // Example REST endpoint:
        //
        //  @PostMapping("/api/auth/register")
        //  public UserDto register(@RequestBody RegisterRequest req) { ... }
        //
        // Front-end:
        //
        //  fetch("/api/auth/register", {
        //      method: "POST",
        //      headers: { "Content-Type": "application/json" },
        //      body: JSON.stringify({ 
        //          user_id: userId,
        //          email: email,
        //          password: password 
        //      })
        //  })
        //  .then(res => {
        //      if (!res.ok) throw new Error("Registration failed");
        //      return res.json();
        //  })
        //  .then(user => {
        //      alert("Account created successfully!");
        //      onLoginSuccess(user);
        //  })
        //  .catch(err => alert(err.message));
        //
        
        // Create new user with timestamp
        const timestamp = new Date().toISOString(); // ISO 8601 format
        const newUser = {
            user_id: userId,
            email: email,
            password: password, // In production, this should NEVER be stored in plain text
            created_at: timestamp
        };

        // Save user (mock storage - replace with backend)
        saveUser(newUser);

        alert(`Account created successfully!\nUser ID: ${userId}\nCreated at: ${new Date(timestamp).toLocaleString()}`);

        // Auto-login after registration
        const mockUser = {
            user_id: userId,
            email: email,
            name: userId,
            created_at: timestamp
        };
        onLoginSuccess(mockUser);

        // Clear registration form
        document.getElementById("register-user-id").value = "";
        document.getElementById("register-email").value = "";
        document.getElementById("register-password").value = "";
    });
}

function onLoginSuccess(user) {
    currentUser = user;

    // Hide login screen
    document.getElementById("login-screen").style.display = "none";

    // Show header + main app
    document.querySelector("header").classList.remove("hidden");
    document.querySelector("main").classList.remove("hidden");

    // Set profile username
    const profileUsername = document.getElementById("profile-username");
    if (profileUsername && currentUser.name) {
        profileUsername.textContent = currentUser.name;
    }

    // Optionally, fetch user-specific favourites/history here from backend:
    //
    // fetch("/api/profile/me")
    //   .then(res => res.json())
    //   .then(data => { /* hydrate favourites/history */ });
}

// ---------------- Navigation between views ----------------
function setupNavigation() {
    const navButtons = document.querySelectorAll("nav button");
    const sections = {
        home: document.getElementById("view-home"),
        details: document.getElementById("view-details"),
        recs: document.getElementById("view-recs"),
        profile: document.getElementById("view-profile")
    };

    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.view;

            navButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");

            Object.entries(sections).forEach(([key, el]) => {
                el.classList.toggle("active", key === target);
            });

            if (target === "profile") {
                syncProfileLists();
            }
        });
    });
}

// ---------------- HOME – search & barcode stubs ----------------
function setupHomeSearch() {
    document.getElementById("search-btn").addEventListener("click", () => {
        const q = document.getElementById("search-input").value.trim();
        if (!q) {
            alert("Enter a product name to search.");
            return;
        }

        // ********** SPRING BOOT BACKEND INTEGRATION (LATER) **********
        // fetch(`/api/products/search?query=${encodeURIComponent(q)}`)
        //   .then(res => res.json())
        //   .then(data => { /* update UI */ });

        // Mock search:
        const found = mockProducts.find(p =>
            p.name.toLowerCase().includes(q.toLowerCase())
        );
        if (found) {
            selectProduct(found);
            addToRecent(found);
            alert(`Showing details for: ${found.name}`);
            document.querySelector('nav button[data-view="details"]').click();
        } else {
            alert("No product found (mock data).");
        }
    });

    document.getElementById("scan-btn").addEventListener("click", () => {
        // ********** BARCODE / PRODUCT LOOKUP INTEGRATION **********
        // fetch(`/api/products/by-barcode/${encodeURIComponent(code)}`)
        //   .then(res => res.json())
        //   .then(product => selectProduct(product));
        alert("Barcode scanning to be implemented.");
    });
}

// ---------------- PRODUCT DETAILS ----------------
function setupDetails() {
    document.getElementById("details-add-to-cart").addEventListener("click", () => {
        // ********** CART + DB INTEGRATION **********
        // fetch("/api/cart/items", {
        //   method: "POST",
        //   headers: {"Content-Type":"application/json"},
        //   body: JSON.stringify({ productId: selectedProduct.id, quantity: 1 })
        // });
        alert(`(Mock) Added ${selectedProduct.name} to cart`);
        addToFavourites(selectedProduct);
    });
}

function selectProduct(product) {
    selectedProduct = product;

    document.getElementById("details-product-name").textContent = product.name;

    const list = document.getElementById("ingredients-list");
    list.innerHTML = "";
    product.ingredients.forEach(ing => {
        const li = document.createElement("li");
        li.textContent = ing;
        list.appendChild(li);
    });

    const needle = document.getElementById("gauge-needle");
    const angle = -90 + (product.score / 100) * 180; // map 0–100 to -90..90
    needle.style.transform = `rotate(${angle}deg)`;

    document.getElementById("risk-sugar").style.width = product.risks.sugar + "%";
    document.getElementById("risk-additives").style.width = product.risks.additives + "%";
    document.getElementById("risk-allergens").style.width = product.risks.allergens + "%";
}

// ---------------- RECOMMENDATIONS ----------------
function renderRecommendations() {
    const container = document.getElementById("recommend-grid");
    container.innerHTML = "";

    mockProducts.forEach(p => {
        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `
            <div class="rec-card-img">Image</div>
            <div style="margin-top:0.5rem; font-weight:600;">${p.name}</div>
            <button class="btn-pill" style="margin-top:0.75rem;">Add to Cart</button>
        `;

        card.querySelector("button").addEventListener("click", () => {
            // same future POST /api/cart/items as in setupDetails
            alert(`(Mock) Added ${p.name} to cart`);
            addToFavourites(p);
            selectProduct(p);
        });

        container.appendChild(card);
    });
}

// ---------------- History & Favourites (local state) ----------------
function addToRecent(product) {
    recentHistory = [product, ...recentHistory.filter(p => p.id !== product.id)].slice(0, 5);
    renderHistory();
}

function addToFavourites(product) {
    if (!favourites.some(p => p.id === product.id)) {
        favourites.push(product);
        renderFavourites();
    }
}

function renderHistory() {
    const containers = [
        document.getElementById("recent-history"),
        document.getElementById("profile-history")
    ];
    containers.forEach(c => c.innerHTML = "");

    recentHistory.forEach(prod => {
        containers.forEach(c => {
            const row = document.createElement("div");
            row.className = "product-pill";
            row.innerHTML = `
                <span>${prod.name}</span>
                <img src="${prod.img}" alt="">
            `;
            row.addEventListener("click", () => {
                selectProduct(prod);
                document.querySelector('nav button[data-view="details"]').click();
            });
            c.appendChild(row);
        });
    });
}

function renderFavourites() {
    const containers = [
        document.getElementById("favourites-strip"),
        document.getElementById("profile-favourites")
    ];
    containers.forEach(c => c.innerHTML = "");

    favourites.forEach(prod => {
        containers.forEach(c => {
            const row = document.createElement("div");
            row.className = "product-pill";
            row.innerHTML = `
                <span>${prod.name}</span>
                <img src="${prod.img}" alt="">
            `;
            row.addEventListener("click", () => {
                selectProduct(prod);
                document.querySelector('nav button[data-view="details"]').click();
            });
            c.appendChild(row);
        });
    });
}

function syncProfileLists() {
    renderFavourites();
    renderHistory();
}

// ---------------- PROFILE ----------------
function setupProfile() {
    document.getElementById("edit-name-btn").addEventListener("click", () => {
        const current = document.getElementById("profile-username").textContent.trim();
        const name = prompt("Enter display name:", current || (currentUser?.name || "User"));
        if (name) {
            document.getElementById("profile-username").textContent = name;

            if (currentUser) currentUser.name = name;

            // ********** PROFILE + DB INTEGRATION **********
            // Example:
            // fetch("/api/profile", {
            //   method:"PUT",
            //   headers:{"Content-Type":"application/json"},
            //   body:JSON.stringify({ username: name })
            // });
        }
    });
}

// ---------------- LOGOUT ----------------
function setupLogout() {
    document.getElementById("logout-btn").addEventListener("click", () => {
        // Clear user data
        currentUser = null;
        
        // Clear login form
        document.getElementById("login-email").value = "";
        document.getElementById("login-password").value = "";
        
        // Clear registration form
        document.getElementById("register-user-id").value = "";
        document.getElementById("register-email").value = "";
        document.getElementById("register-password").value = "";
        
        // Hide header + main app
        document.querySelector("header").classList.add("hidden");
        document.querySelector("main").classList.add("hidden");
        
        // Show login screen (ensure login form is visible, not registration)
        const loginForm = document.getElementById("login-form");
        const registerForm = document.getElementById("register-form");
        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");
        document.getElementById("login-screen").style.display = "flex";
        
        // Reset navigation to home view (for next login)
        const navButtons = document.querySelectorAll("nav button");
        navButtons.forEach(b => b.classList.remove("active"));
        const homeBtn = document.querySelector('nav button[data-view="home"]');
        if (homeBtn) homeBtn.classList.add("active");
        
        const sections = document.querySelectorAll(".section");
        sections.forEach(s => s.classList.remove("active"));
        const homeSection = document.getElementById("view-home");
        if (homeSection) homeSection.classList.add("active");
        
        // ********** SPRING BOOT LOGOUT INTEGRATION **********
        // Example:
        // fetch("/api/auth/logout", { method: "POST" })
        //   .then(() => { /* handle logout */ });
    });
}
