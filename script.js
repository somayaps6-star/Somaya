const defaultProjects = [
    {
        id: 1,
        title: "Financial Analysis",
        description: "Financial reporting and performance analysis.",
        tools: "Excel • Wakeed • Financial Reporting",
        category: "Finance",
        image: "",
        link: ""
    },
    {
        id: 2,
        title: "Strategic Agility Research",
        description: "Statistical analysis of research data using SPSS.",
        tools: "SPSS • Statistical Analysis",
        category: "Research",
        image: "",
        link: ""
    },
    {
        id: 3,
        title: "Food Inventory Analysis",
        description: "Business data analysis to understand inventory waste and damaged products.",
        tools: "AI • Data Analysis",
        category: "Data Analytics",
        image: "",
        link: ""
    }
];

function getProjects() {
    const saved = localStorage.getItem("somayaProjects");
    return saved ? JSON.parse(saved) : defaultProjects;
}

function saveProjects(projects) {
    localStorage.setItem("somayaProjects", JSON.stringify(projects));
}

function displayProjects() {
    const container = document.getElementById("project-list");
    if (!container) return;

    const projects = getProjects();

    container.innerHTML = projects.map(project => `
        <article class="card">
            ${project.image ? `<img src="${project.image}" alt="${project.title}" style="width:100%;border-radius:8px;">` : ""}
            <h3>${escapeHTML(project.title)}</h3>
            <p>${escapeHTML(project.description)}</p>
            <span>${escapeHTML(project.tools)}</span>
            ${project.link ? `<p><a href="${safeURL(project.link)}" target="_blank" rel="noopener noreferrer">View Project →</a></p>` : ""}
        </article>
    `).join("");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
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
        return ["https:", "http:"].includes(url.protocol) ? url.href : "#";
    } catch {
        return "#";
    }
}

document.addEventListener("DOMContentLoaded", displayProjects);
