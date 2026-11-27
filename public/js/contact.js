
/* =========================================
   LA BELLE ORIENTATION
   CONTACT PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // Numéro WhatsApp de La Belle Orientation
    const WHATSAPP_NUMBER = "212691544100";

    // URL de notre backend
    const API_URL = `${window.location.origin}/api/contacts`;

    // Éléments HTML
    const languageSelect = document.getElementById("languageSelect");
    const menuToggle = document.getElementById("menuToggle");
    const navigation = document.getElementById("navigation");
    const contactForm = document.getElementById("contactForm");
    const currentYear = document.getElementById("currentYear");

    // Langue enregistrée
    let currentLanguage = localStorage.getItem("lbo-language") || "fr";

    if (!translations[currentLanguage]) {
        currentLanguage = "fr";
    }

    // Appliquer la langue au chargement
    applyTranslations(currentLanguage);

    if (languageSelect) {
        languageSelect.value = currentLanguage;

        languageSelect.addEventListener("change", () => {
            currentLanguage = languageSelect.value;
            applyTranslations(currentLanguage);
        });
    }

    // Menu mobile
    if (menuToggle && navigation) {

        menuToggle.addEventListener("click", () => {
            navigation.classList.toggle("active");

            const isOpen = navigation.classList.contains("active");

            menuToggle.textContent = isOpen ? "✕" : "☰";
            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Fermer le menu" : "Ouvrir le menu"
            );
        });

        navigation.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navigation.classList.remove("active");
                menuToggle.textContent = "☰";
            });
        });
    }

    // Année automatique dans le footer
    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // Envoi du formulaire vers Supabase et WhatsApp
    if (contactForm) {

        contactForm.addEventListener("submit", async (event) => {

            event.preventDefault();

            if (!contactForm.reportValidity()) {
                return;
            }

            const dictionary = translations[currentLanguage];

            // Récupération de la case de consentement
            const consentInput =
                document.getElementById("consent") ||
                contactForm.querySelector('[name="consent"]');

            if (!consentInput || !consentInput.checked) {
                alert(dictionary.validationError);
                return;
            }

            // Récupération des informations du formulaire
            const formData = {
                full_name: document.getElementById("fullName").value.trim(),
                email: document.getElementById("email").value.trim(),
                phone: document.getElementById("phone").value.trim(),
                country: document.getElementById("country").selectedOptions[0].textContent.trim(),
                education_level: document.getElementById("level").selectedOptions[0].textContent.trim(),
                service: document.getElementById("service").selectedOptions[0].textContent.trim(),
                message: document.getElementById("message").value.trim(),
                consent: true
            };

            // Préparer le message WhatsApp
            const whatsappMessage = [
                `*${dictionary.whatsappMessageTitle}*`,
                "",
                `*${dictionary.whatsappName} :* ${formData.full_name}`,
                `*${dictionary.whatsappEmail} :* ${formData.email}`,
                `*${dictionary.whatsappPhone} :* ${formData.phone}`,
                `*${dictionary.whatsappCountry} :* ${formData.country}`,
                `*${dictionary.whatsappLevel} :* ${formData.education_level}`,
                `*${dictionary.whatsappService} :* ${formData.service}`,
                "",
                `*${dictionary.whatsappMessage} :*`,
                formData.message
            ].join("\n");

            const whatsappURL =
                `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;

            // Éviter plusieurs envois simultanés
            const submitButton = contactForm.querySelector('[type="submit"]');

            if (submitButton) {
                submitButton.disabled = true;
            }

            // Préouvrir un onglet pour éviter le blocage de WhatsApp
            const whatsappWindow = window.open("about:blank", "_blank");

            try {

                // Envoyer les données au backend
                const response = await fetch(API_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(formData)
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Erreur lors de l'enregistrement.");
                }

                // La demande est enregistrée : ouvrir WhatsApp
                if (whatsappWindow) {
                    whatsappWindow.location.href = whatsappURL;
                } else {
                    window.location.href = whatsappURL;
                }

                alert(
                    dictionary.requestSaved ||
                    "Votre demande a bien été enregistrée. Vous pouvez maintenant confirmer son envoi sur WhatsApp."
                );

                contactForm.reset();

            } catch (error) {

                console.error("Erreur d'envoi :", error);

                if (whatsappWindow) {
                    whatsappWindow.close();
                }

                alert(
                    dictionary.requestError ||
                    "Une erreur est survenue. Votre demande n'a pas pu être enregistrée. Veuillez réessayer."
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                }
            }
        });
    }

});
