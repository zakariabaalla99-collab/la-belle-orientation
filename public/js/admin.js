
/* ========================================
   LA BELLE ORIENTATION - ADMIN DASHBOARD
======================================== */

// ========================================
// 1. CONFIGURATION SUPABASE
// ========================================

const SUPABASE_URL = "https://fmrkwjvcwrzbkxjzhcnn.supabase.co";

// Garde ici ta clé publique déjà configurée.
const SUPABASE_PUBLIC_KEY = "sb_publishable_1w_eB6LqH20QhIJF9b9pKQ_7h91W9GI";

const API_URL = `${window.location.origin}/api`;

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLIC_KEY
);

// ========================================
// 2. ÉLÉMENTS HTML
// ========================================

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const logoutButton = document.getElementById("logoutButton");
const refreshButton = document.getElementById("refreshButton");
const exportFilteredButton = document.getElementById("exportFilteredButton");
const exportAllButton = document.getElementById("exportAllButton");
const statusFilter = document.getElementById("statusFilter");
const searchInput = document.getElementById("searchInput");

const dashboardMessage = document.getElementById("dashboardMessage");

// Fenêtre de détails
const contactModal = document.getElementById("contactModal");
const closeModal = document.getElementById("closeModal");
const closeModalButton = document.getElementById("closeModalButton");
const contactsTableBody = document.getElementById("contactsTableBody");

let contacts = [];

// ========================================
// 3. AFFICHAGE DES MESSAGES
// ========================================

function showLoginMessage(message, type) {
    loginMessage.textContent = message;
    loginMessage.className = "message " + type;
}

function showDashboardMessage(message, type) {
    dashboardMessage.textContent = message;
    dashboardMessage.className = "message " + type;
}

// ========================================
// 4. PROTECTION HTML
// ========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// ========================================
// 5. APPEARANCE DES SECTIONS
// ========================================

function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
}

function showLogin() {
    dashboardSection.hidden = true;
    loginSection.hidden = false;
}

// ========================================
// 6. REQUÊTES AU BACKEND
// ========================================

async function apiRequest(endpoint, options = {}) {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        throw new Error("Votre session a expiré. Reconnectez-vous.");
    }

    const response = await fetch(API_URL + endpoint, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + data.session.access_token,
            ...options.headers
        }
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Une erreur est survenue."
        );
    }

    return result;
}

// ========================================
// 7. CONNEXION ADMINISTRATEUR
// ========================================

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Connexion en cours...";

    showLoginMessage("", "");

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            throw error;
        }

        if (!data.user) {
            throw new Error("Utilisateur introuvable.");
        }

        // Vérifier l'accès administrateur auprès du backend
        await loadContacts();

        showDashboard();

    } catch (error) {
        console.error("Erreur de connexion :", error);

        showLoginMessage(
            error.message === "Failed to fetch"
                ? "Impossible de contacter le serveur. Vérifiez qu'il fonctionne."
                : error.message,
            "error"
        );

        loginButton.disabled = false;
        loginButton.textContent = "Se connecter";
    }
});

// ========================================
// 8. CHARGER LES DEMANDES
// ========================================

async function loadContacts() {
    contactsTableBody.innerHTML = `
        <tr>
            <td colspan="6">Chargement des demandes...</td>
        </tr>
    `;

    try {
        const result = await apiRequest("/admin/contacts");

        contacts = result.contacts || [];

        updateStatistics();
        displayContacts();

        showDashboardMessage(
            contacts.length + " demande(s) chargée(s).",
            "success"
        );

    } catch (error) {
        console.error("Erreur chargement :", error);

        contactsTableBody.innerHTML = `
            <tr>
                <td colspan="6">Impossible de charger les demandes.</td>
            </tr>
        `;

        showDashboardMessage(error.message, "error");

        throw error;
    }
}

// ========================================
// 9. STATISTIQUES
// ========================================

function updateStatistics() {
    const total = contacts.length;

    const newRequests = contacts.filter(
        contact => contact.status === "Nouvelle"
    ).length;

    const inProgress = contacts.filter(
        contact => contact.status === "En cours"
    ).length;

    const completed = contacts.filter(
        contact => contact.status === "Terminée"
    ).length;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("newCount").textContent = newRequests;
    document.getElementById("progressCount").textContent = inProgress;
    document.getElementById("completedCount").textContent = completed;
}

// ========================================
// 10. AFFICHER LES DEMANDES
// ========================================


function displayContacts() {
    const selectedStatus = statusFilter.value;
    const searchTerm = searchInput.value.trim().toLowerCase();

    const filteredContacts = contacts.filter(contact => {
        const matchesStatus =
            selectedStatus === "Tous" ||
            contact.status === selectedStatus;

        const searchableText = [
            contact.full_name,
            contact.email,
            contact.phone,
            contact.service,
            contact.country
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchTerm);

        return matchesStatus && matchesSearch;
    });

    if (filteredContacts.length === 0) {
        contactsTableBody.innerHTML = `
            <tr>
                <td colspan="6">Aucune demande trouvée.</td>
            </tr>
        `;
        return;
    }

    contactsTableBody.innerHTML = filteredContacts.map(contact => {
        const date = contact.created_at
            ? new Date(contact.created_at).toLocaleDateString("fr-MA")
            : "Non disponible";

        return `
            <tr>
                <td>
                    <strong>${escapeHTML(contact.full_name)}</strong>
                </td>

                <td>
                    ${escapeHTML(contact.email)}<br>
                    ${escapeHTML(contact.phone)}
                </td>

                <td>${escapeHTML(contact.service)}</td>

                <td>${escapeHTML(date)}</td>

                <td>
                    <select
                        class="status-select"
                        data-action="status"
                        data-id="${escapeHTML(contact.id)}"
                    >
                        <option value="Nouvelle"
                            ${contact.status === "Nouvelle" ? "selected" : ""}>
                            Nouvelle
                        </option>

                        <option value="En cours"
                            ${contact.status === "En cours" ? "selected" : ""}>
                            En cours
                        </option>

                        <option value="Terminée"
                            ${contact.status === "Terminée" ? "selected" : ""}>
                            Terminée
                        </option>
                    </select>
                </td>

                <td>
                    <div class="action-buttons">

                        <button
                            class="btn-view"
                            data-action="view"
                            data-id="${escapeHTML(contact.id)}"
                        >
                            Voir
                        </button>

                        <button
                            class="btn-whatsapp"
                            data-action="whatsapp"
                            data-id="${escapeHTML(contact.id)}"
                        >
                            WhatsApp
                        </button>

                        <button
                            class="btn-delete"
                            data-action="delete"
                            data-id="${escapeHTML(contact.id)}"
                        >
                            Supprimer
                        </button>

                    </div>
                </td>
            </tr>
        `;
    }).join("");
}


// ========================================
// 11. FILTRER LES DEMANDES
// ========================================

statusFilter.addEventListener("change", () => {
    displayContacts();
});

searchInput.addEventListener("input", () => {
    displayContacts();
});

// ========================================
// AFFICHER LES DÉTAILS D'UNE DEMANDE
// ========================================

function openContactModal(contact) {
    document.getElementById("detailName").textContent = contact.full_name || "-";
    document.getElementById("detailEmail").textContent = contact.email || "-";
    document.getElementById("detailPhone").textContent = contact.phone || "-";
    document.getElementById("detailCountry").textContent = contact.country || "-";
    document.getElementById("detailLevel").textContent = contact.education_level || "-";
    document.getElementById("detailService").textContent = contact.service || "-";

    document.getElementById("detailDate").textContent =
        contact.created_at
            ? new Date(contact.created_at).toLocaleString("fr-MA")
            : "Non disponible";

    document.getElementById("detailStatus").textContent = contact.status || "-";
    document.getElementById("detailMessage").textContent = contact.message || "-";

    contactModal.hidden = false;
}

// Fermer la fenêtre
function closeContactModal() {
    contactModal.hidden = true;
}

closeModal.addEventListener("click", closeContactModal);
closeModalButton.addEventListener("click", closeContactModal);

// Fermer en cliquant sur le fond
contactModal.addEventListener("click", (event) => {
    if (event.target === contactModal) {
        closeContactModal();
    }
});

// Fermer avec la touche Échap
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !contactModal.hidden) {
        closeContactModal();
    }
});

// ========================================
// 12. VOIR UNE DEMANDE
// ========================================

contactsTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const contact = contacts.find(item => item.id === id);

    if (!contact) return;

    if (action === "view") {
        openContactModal(contact);
    }

    if (action === "whatsapp") {
    let phone = String(contact.phone || "").replace(/\D/g, "");

    // Convertir les numéros marocains locaux au format international
    if (phone.startsWith("0")) {
        phone = "212" + phone.substring(1);
    } else if (phone.length === 9 && /^[5-7]/.test(phone)) {
        phone = "212" + phone;
    }

    if (!phone) {
        alert("Aucun numéro de téléphone disponible.");
        return;
    }

    const message =
        "Bonjour " + contact.full_name +
        ", nous vous contactons concernant votre demande auprès de La Belle Orientation.";

    const whatsappURL =
        "https://wa.me/" + phone +
        "?text=" + encodeURIComponent(message);

    window.open(whatsappURL, "_blank", "noopener,noreferrer");
    }

    if (action === "delete") {
        deleteContact(id);
    }
});

// ========================================
// 13. MODIFIER LE STATUT
// ========================================

contactsTableBody.addEventListener("change", async (event) => {
    const select = event.target.closest(
        'select[data-action="status"]'
    );

    if (!select) return;

    const id = select.dataset.id;
    const status = select.value;

    select.disabled = true;

    try {
        await apiRequest(
            "/admin/contacts/" + encodeURIComponent(id) + "/status",
            {
                method: "PATCH",
                body: JSON.stringify({ status })
            }
        );

        const contact = contacts.find(item => item.id === id);

        if (contact) {
            contact.status = status;
        }

        updateStatistics();
        displayContacts();

        showDashboardMessage(
            "Statut modifié avec succès.",
            "success"
        );

    } catch (error) {
        console.error("Erreur modification :", error);

        showDashboardMessage(error.message, "error");

        await loadContacts();

    } finally {
        select.disabled = false;
    }
});

// ========================================
// 14. SUPPRIMER UNE DEMANDE
// ========================================

async function deleteContact(id) {
    const confirmed = confirm(
        "Voulez-vous vraiment supprimer cette demande ? Cette action est définitive."
    );

    if (!confirmed) return;

    try {
        await apiRequest(
            "/admin/contacts/" + encodeURIComponent(id),
            {
                method: "DELETE"
            }
        );

        contacts = contacts.filter(contact => contact.id !== id);

        updateStatistics();
        displayContacts();

        showDashboardMessage(
            "Demande supprimée avec succès.",
            "success"
        );

    } catch (error) {
        console.error("Erreur suppression :", error);

        showDashboardMessage(error.message, "error");
    }
}

// ========================================
// 15. ACTUALISER LES DEMANDES
// ========================================

refreshButton.addEventListener("click", async () => {
    refreshButton.disabled = true;
    refreshButton.textContent = "Actualisation...";

    try {
        await loadContacts();
    } finally {
        refreshButton.disabled = false;
        refreshButton.textContent = "Actualiser";
    }
});

// ========================================
// 16. DÉCONNEXION
// ========================================

logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        showDashboardMessage(
            "Impossible de se déconnecter.",
            "error"
        );

        return;
    }

    contacts = [];
    loginForm.reset();

    loginButton.disabled = false;
    loginButton.textContent = "Se connecter";

    showLogin();
});

// ========================================
// 17. VÉRIFIER LA SESSION AU DÉMARRAGE
// ========================================

async function checkExistingSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        showLogin();
        return;
    }

    try {
        await loadContacts();
        showDashboard();

    } catch (error) {
        await supabaseClient.auth.signOut();
        showLogin();
    }
}

checkExistingSession();


// ========================================
// 18. EXPORT EXCEL
// ========================================

// Préparer les données Excel
function prepareExcelData(requests) {
    return requests.map(contact => ({
        "Nom complet": contact.full_name || "",
        "Email": contact.email || "",
        "Téléphone": contact.phone || "",
        "Pays": contact.country || "",
        "Niveau d'études": contact.education_level || "",
        "Service demandé": contact.service || "",
        "Message": contact.message || "",
        "Statut": contact.status || "",
        "Date de demande": contact.created_at
            ? new Date(contact.created_at).toLocaleString("fr-MA")
            : ""
    }));
}

// Créer et télécharger le fichier Excel
function exportToExcel(requests, filename) {
    if (!window.XLSX) {
        alert("La bibliothèque Excel n'a pas pu être chargée. Vérifiez votre connexion Internet.");
        return;
    }

    if (requests.length === 0) {
        alert("Aucune demande à exporter.");
        return;
    }

    const excelData = prepareExcelData(requests);

    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Ajuster la largeur des colonnes
    worksheet["!cols"] = [
        { wch: 25 },
        { wch: 30 },
        { wch: 18 },
        { wch: 15 },
        { wch: 18 },
        { wch: 28 },
        { wch: 45 },
        { wch: 15 },
        { wch: 22 }
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Demandes étudiants"
    );

    XLSX.writeFile(workbook, filename);
}

// Exporter les demandes actuellement filtrées
exportFilteredButton.addEventListener("click", () => {
    const selectedStatus = statusFilter.value;
    const searchTerm = searchInput.value.trim().toLowerCase();

    const filteredRequests = contacts.filter(contact => {
        const matchesStatus =
            selectedStatus === "Tous" ||
            contact.status === selectedStatus;

        const searchableText = [
            contact.full_name,
            contact.email,
            contact.phone,
            contact.service,
            contact.country
        ].join(" ").toLowerCase();

        return matchesStatus &&
            searchableText.includes(searchTerm);
    });

    exportToExcel(
        filteredRequests,
        "Demandes_La_Belle_Orientation_filtrees.xlsx"
    );
});

// Exporter toutes les demandes
exportAllButton.addEventListener("click", () => {
    exportToExcel(
        contacts,
        "Demandes_La_Belle_Orientation.xlsx"
    );
});
