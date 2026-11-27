
// ========================================
// LA BELLE ORIENTATION
// MAIN JAVASCRIPT
// ========================================

// MENU MOBILE
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

menuToggle.addEventListener("click", () => {
    navigation.classList.toggle("active");
});

// Fermer le menu après un clic
document.querySelectorAll(".navigation a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("active");
    });
});

// LANGUES
const languageSelect = document.getElementById("languageSelect");

function changeLanguage(language) {

    const selectedTranslations = translations[language];

    if (!selectedTranslations) return;

    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach(element => {

        const key = element.dataset.i18n;

        if (selectedTranslations[key]) {
            element.innerHTML = selectedTranslations[key];
        }

    });

    localStorage.setItem("lbo-language", language);

    navigation.classList.remove("active");
}

// Changement de langue
languageSelect.addEventListener("change", event => {
    changeLanguage(event.target.value);
});

// Restaurer la langue choisie
const savedLanguage = localStorage.getItem("lbo-language") || "fr";

languageSelect.value = savedLanguage;
changeLanguage(savedLanguage);

// ANNÉE AUTOMATIQUE
document.getElementById("currentYear").textContent =
    new Date().getFullYear();

console.log("La Belle Orientation website loaded successfully!");
