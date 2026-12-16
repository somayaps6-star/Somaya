// ======================================
// SUPABASE CONNECTION
// ======================================

const SUPABASE_URL = "https://zcejmjelxbqwjeopsvcq.supabase.co";

const SUPABASE_KEY = "sb_publishable_1FJ1gaPdipWLBz_BKbWLuQ_4h0Bwauw";

const ADMIN_UID = "fc5eabb2-e9bf-45c9-9919-9cace2b5a504";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ======================================
// HELPER FUNCTIONS
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function safeURL(value) {
    try {
        const url = new URL(value);

        return ["https:", "http:"].includes(url.protocol)
            ? url.href
            : "";
    } catch {
        return "";
    }
}

function showMessage(message, isError = false) {
    const element = document.getElementById("admin-message");

    element.textContent = message;
    element.style.color = isError ? "#B42318" : "#247A4B";
}


// ======================================
// DISPLAY PROJECTS
// ======================================

async function displayProjects() {

    const container = document.getElementById("project-list");

    container.innerHTML = '<p class="loading">Loading projects...</p>';

    const { data: projects, error } = await supabaseClient
        .from("project")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Projects error:", error);

        container.innerHTML =
            '<p>Unable to load projects. Please try again later.</p>';

        return;
    }

    if (!projects || projects.length === 0) {
        container.innerHTML =
            '<p class="loading">Projects will be added soon.</p>';

        return;
    }

    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    const isAdmin =
        sessionData.session?.user?.id === ADMIN_UID;

    container.innerHTML = projects.map(project => {

        const image = safeURL(project.image_url);
        const link = safeURL(project.project_url);

        return `
            <article class="card">

                ${
                    image
                    ? `<img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(project.title)}"
                        class="card-image"
                        loading="lazy"
                    >`
                    : ""
                }

                ${
                    project.category
                    ? `<span class="project-category">
                        ${escapeHTML(project.category)}
                    </span>`
                    : ""
                }

                <h3>${escapeHTML(project.title)}</h3>

                <p>${escapeHTML(project.description)}</p>

                ${
                    project.tools
                    ? `<span class="project-tools">
                        ${escapeHTML(project.tools)}
                    </span>`
                    : ""
                }

                ${
                    link
                    ? `<a
                        href="${escapeHTML(link)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="project-link">
                        View Project →
                    </a>`
                    : ""
                }

                ${
                    isAdmin
                    ? `
                        <div class="admin-actions">

                            <button
                                class="edit-button"
                                data-edit="${escapeHTML(project.id)}">
                                Edit
                            </button>

                            <button
                                class="delete-button"
                                data-delete="${escapeHTML(project.id)}">
                                Delete
                            </button>

                        </div>
                    `
                    : ""
                }

            </article>
        `;

    }).join("");
}


// ======================================
// ADMIN LOGIN
// ======================================

const loginForm = document.getElementById("login-form");

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("admin-email").value;
    const password = document.getElementById("admin-password").value;

    showMessage("Signing in...");

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        showMessage(error.message, true);
        return;
    }

    if (data.user.id !== ADMIN_UID) {

        await supabaseClient.auth.signOut();

        showMessage(
            "This account does not have administrator access.",
            true
        );

        return;
    }

    loginForm.reset();

    updateAdminUI(data.user);

    await displayProjects();

    showMessage("Welcome! You are logged in.");

});


// ======================================
// ADMIN INTERFACE
// ======================================

function updateAdminUI(user) {

    const loginArea = document.getElementById("login-area");
    const managementArea = document.getElementById("management-area");

    const isAdmin = user && user.id === ADMIN_UID;

    loginArea.classList.toggle("hidden", isAdmin);

    managementArea.classList.toggle("hidden", !isAdmin);

}


// ======================================
// SHOW / HIDE ADMIN PANEL
// ======================================

document.getElementById("admin-login-toggle")
.addEventListener("click", function() {

    const panel = document.getElementById("admin-panel");

    panel.classList.toggle("hidden");

    panel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});


// ======================================
// ADD / UPDATE PROJECT
// ======================================

const projectForm = document.getElementById("project-form");

projectForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    const user = sessionData.session?.user;

    if (!user || user.id !== ADMIN_UID) {
        showMessage("Please log in as administrator.", true);
        return;
    }

    const projectId = document.getElementById("project-id").value;

    const project = {

        title: document.getElementById("project-title").value.trim(),

        description: document.getElementById("project-description").value.trim(),

        category: document.getElementById("project-category").value.trim(),

        tools: document.getElementById("project-tools").value.trim(),

        image_url: document.getElementById("project-image").value.trim(),

        project_url: document.getElementById("project-url").value.trim()

    };

    showMessage("Saving project...");

    let result;

    if (projectId) {

        result = await supabaseClient
            .from("project")
            .update(project)
            .eq("id", projectId);

    } else {

        result = await supabaseClient
            .from("project")
            .insert([project]);

    }

    if (result.error) {

        showMessage(result.error.message, true);

        return;
    }

    showMessage(
        projectId
        ? "Project updated successfully!"
        : "Project added successfully!"
    );

    resetProjectForm();

    await displayProjects();

});


// ======================================
// EDIT PROJECT
// ======================================

document.getElementById("project-list")
.addEventListener("click", async function(event) {

    const editButton = event.target.closest("[data-edit]");

    if (!editButton) return;

    const projectId = editButton.dataset.edit;

    const { data: project, error } = await supabaseClient
        .from("project")
        .select("*")
        .eq("id", projectId)
        .single();

    if (error) {
        showMessage(error.message, true);
        return;
    }

    document.getElementById("project-id").value = project.id;

    document.getElementById("project-title").value = project.title || "";

    document.getElementById("project-description").value =
        project.description || "";

    document.getElementById("project-category").value =
        project.category || "";

    document.getElementById("project-tools").value =
        project.tools || "";

    document.getElementById("project-image").value =
        project.image_url || "";

    document.getElementById("project-url").value =
        project.project_url || "";

    document.getElementById("form-title").textContent = "Edit Project";

    document.getElementById("project-form")
        .scrollIntoView({ behavior: "smooth" });

});


// ======================================
// DELETE PROJECT
// ======================================

document.getElementById("project-list")
.addEventListener("click", async function(event) {

    const deleteButton = event.target.closest("[data-delete]");

    if (!deleteButton) return;

    const projectId = deleteButton.dataset.delete;

    if (!confirm("Are you sure you want to delete this project?")) {
        return;
    }

    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    if (sessionData.session?.user?.id !== ADMIN_UID) {
        showMessage("Administrator access required.", true);
        return;
    }

    const { error } = await supabaseClient
        .from("project")
        .delete()
        .eq("id", projectId);

    if (error) {
        showMessage(error.message, true);
        return;
    }

    showMessage("Project deleted successfully!");

    await displayProjects();

});


// ======================================
// RESET FORM
// ======================================

function resetProjectForm() {

    projectForm.reset();

    document.getElementById("project-id").value = "";

    document.getElementById("form-title").textContent =
        "Add New Project";

}

document.getElementById("cancel-edit")
.addEventListener("click", resetProjectForm);


// ======================================
// LOGOUT
// ======================================

document.getElementById("logout-button")
.addEventListener("click", async function() {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        showMessage(error.message, true);
        return;
    }

    updateAdminUI(null);

    resetProjectForm();

    await displayProjects();

    showMessage("You have logged out successfully.");

});


// ======================================
// INITIALIZE WEBSITE
// ======================================

async function initializeWebsite() {

    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error(error);
    }

    const user = data.session?.user || null;

    updateAdminUI(user);

    await displayProjects();

}

initializeWebsite();


// Update interface when authentication changes
supabaseClient.auth.onAuthStateChange((event, session) => {

    updateAdminUI(session?.user || null);

    if (event === "SIGNED_OUT" || event === "SIGNED_IN") {
        displayProjects();
    }

});
