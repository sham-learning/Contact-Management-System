
let contacts = [];

try {
    const saved = JSON.parse(localStorage.getItem("contacts"));
    contacts = Array.isArray(saved) ? saved : [];
} catch {
    contacts = [];
}

const contactForm = document.getElementById("contactForm");
const contactList = document.getElementById("contactList");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");

const categories = ["Personal", "Work", "Family", "Other"];

function createId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 10);
}

// Save contacts permanently in browser
function saveContacts() {
    localStorage.setItem("contacts", JSON.stringify(contacts));
}

// Prevent HTML injection
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Automatic avatar generator
function generateAvatar(name) {
    const initials = name.trim().split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("").toUpperCase();

    const colors = [
        ["#dbeafe", "#1d4ed8"],
        ["#dcfce7", "#15803d"],
        ["#f3e8ff", "#7e22ce"],
        ["#ffedd5", "#c2410c"],
        ["#fce7f3", "#be185d"]
    ];

    const index = name.charCodeAt(0) % colors.length;
    const color = colors[index] || colors[0];

    return `<div class="avatar"
        style="background:${color[0]};color:${color[1]}">
        ${escapeHTML(initials)}
        </div>`;
}

// Display contacts and live search
function displayContacts() {
    const search = searchInput.value.toLowerCase().trim();
    const filter = categoryFilter.value;

    const filteredContacts = contacts.filter(contact => {
        const matchesSearch = [
            contact.name,
            contact.phone,
            contact.email,
            contact.address
        ].some(value =>
            String(value || "").toLowerCase().includes(search)
        );

        const matchesCategory =
            filter === "All" || contact.category === filter;

        return matchesSearch && matchesCategory;
    });

    contactList.innerHTML = "";

    document.getElementById("emptyState").style.display =
        filteredContacts.length === 0 ? "block" : "none";

    filteredContacts.forEach(contact => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <div class="contact-name">
                    ${generateAvatar(contact.name)}
                    ${escapeHTML(contact.name)}
                </div>
            </td>
            <td>${escapeHTML(contact.phone)}</td>
            <td>${escapeHTML(contact.email || "-")}</td>
            <td>
                <span class="category-tag">
                    ${escapeHTML(contact.category)}
                </span>
            </td>
            <td>
                <div class="actions">
                    <button class="action-btn view-btn">View</button>
                    <button class="action-btn edit-btn">Edit</button>
                    <button class="action-btn delete-btn">Delete</button>
                </div>
            </td>
        `;

        row.querySelector(".view-btn").onclick =
            () => viewContact(contact.id);

        row.querySelector(".edit-btn").onclick =
            () => editContact(contact.id);

        row.querySelector(".delete-btn").onclick =
            () => deleteContact(contact.id);

        contactList.appendChild(row);
    });

    updateStats();
}

// Dashboard statistics
function updateStats() {
    document.getElementById("totalCount").textContent =
        contacts.length;

    document.getElementById("personalCount").textContent =
        contacts.filter(c => c.category === "Personal").length;

    document.getElementById("workCount").textContent =
        contacts.filter(c => c.category === "Work").length;
}

// Open add contact form
function openForm() {
    contactForm.reset();
    document.getElementById("contactId").value = "";
    document.getElementById("formTitle").textContent = "Add Contact";
    document.getElementById("contactModal").style.display = "flex";
    document.getElementById("name").focus();
}

function closeForm() {
    document.getElementById("contactModal").style.display = "none";
}

// Create and update contacts
contactForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const id = document.getElementById("contactId").value;

    const contact = {
        id: id || createId(),
        name: document.getElementById("name").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email: document.getElementById("email").value.trim(),
        category: document.getElementById("category").value,
        address: document.getElementById("address").value.trim()
    };

    if (!contact.name || contact.phone.replace(/\D/g, "").length < 7) {
        showToast("Please enter a valid name and phone number.", true);
        return;
    }

    if (id) {
        const index = contacts.findIndex(c => c.id === id);

        if (index !== -1) {
            contacts[index] = contact;
        }
    } else {
        contacts.push(contact);
    }

    saveContacts();
    closeForm();
    showAll();

    showToast(id
        ? "Contact updated successfully!"
        : "Contact added successfully!");
});

// View contact
function viewContact(id) {
    const contact = contacts.find(c => c.id === id);
    if (!contact) return;

    document.getElementById("contactDetails").innerHTML = `
        ${generateAvatar(contact.name)}
        <p><strong>Name:</strong> ${escapeHTML(contact.name)}</p>
        <p><strong>Phone:</strong> ${escapeHTML(contact.phone)}</p>
        <p><strong>Email:</strong> ${escapeHTML(contact.email || "Not provided")}</p>
        <p><strong>Category:</strong> ${escapeHTML(contact.category)}</p>
        <p><strong>Address:</strong> ${escapeHTML(contact.address || "Not provided")}</p>
    `;

    document.getElementById("viewModal").style.display = "flex";
}

function closeView() {
    document.getElementById("viewModal").style.display = "none";
}

// Edit contact
function editContact(id) {
    const contact = contacts.find(c => c.id === id);
    if (!contact) return;

    document.getElementById("contactId").value = contact.id;
    document.getElementById("name").value = contact.name;
    document.getElementById("phone").value = contact.phone;
    document.getElementById("email").value = contact.email;
    document.getElementById("category").value = contact.category;
    document.getElementById("address").value = contact.address;

    document.getElementById("formTitle").textContent = "Edit Contact";
    document.getElementById("contactModal").style.display = "flex";
}

// Delete contact
function deleteContact(id) {
    if (confirm("Are you sure you want to delete this contact?")) {
        contacts = contacts.filter(c => c.id !== id);
        saveContacts();
        displayContacts();
        showToast("Contact deleted successfully!");
    }
}

// Search and category filtering
searchInput.addEventListener("input", displayContacts);
categoryFilter.addEventListener("change", displayContacts);

function showAll() {
    searchInput.value = "";
    categoryFilter.value = "All";
    displayContacts();
}

// Export contacts as JSON
function exportContacts() {
    const data = JSON.stringify(contacts, null, 2);

    const blob = new Blob([data], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "contacts.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("Contacts exported successfully!");
}

// Import contacts from JSON
document.getElementById("importFile")
    .addEventListener("change", async function(event) {

    const file = event.target.files[0];
    if (!file) return;

    try {
        const imported = JSON.parse(await file.text());

        if (!Array.isArray(imported)) {
            throw new Error("Invalid JSON format");
        }

        const validContacts = imported.map(contact => {
            if (
                !contact ||
                typeof contact.name !== "string" ||
                !contact.name.trim() ||
                typeof contact.phone !== "string" ||
                !/^[0-9+() -]{7,20}$/.test(contact.phone) ||
                contact.phone.replace(/\D/g, "").length < 7
            ) {
                throw new Error("Invalid contact data");
            }

            return {
                id: createId(),
                name: contact.name.trim(),
                phone: contact.phone.trim(),
                email: typeof contact.email === "string"
                    ? contact.email : "",
                category: categories.includes(contact.category)
                    ? contact.category : "Other",
                address: typeof contact.address === "string"
                    ? contact.address : ""
            };
        });

        if (validContacts.length === 0) {
            showToast("No contacts in this file.", true);
            return;
        }

        if (confirm(`Import ${validContacts.length} contacts?`)) {
            contacts = [...contacts, ...validContacts];
            saveContacts();
            showAll();
            showToast("Contacts imported successfully!");
        }

    } catch (error) {
        showToast("Invalid JSON file or contact data!", true);
    } finally {
        event.target.value = "";
    }
});

// Notification messages
let toastTimer;

function showToast(message, isError = false) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.style.background = isError ? "#dc2626" : "#15803d";
    toast.style.display = "block";

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
}

// Close modal using Escape key
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeForm();
        closeView();
    }
});

// Close modal by clicking outside
document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });
});

// Initial display
displayContacts();
