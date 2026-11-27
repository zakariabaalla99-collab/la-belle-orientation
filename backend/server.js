
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = process.env.PORT || 3000;
console.log("Supabase URL:", new URL(process.env.SUPABASE_URL).origin);

// Middlewares
app.use(cors());
app.use(express.json());

// Connexion Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY
);


// Vérification de l'administrateur
async function verifyAdmin(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentification requise."
        });
    }

    const token = authHeader.split(" ")[1];

    const { data, error } = await supabase.auth.getUser(token);

    if (
        error ||
        !data.user ||
        data.user.id !== process.env.ADMIN_USER_ID
    ) {
        return res.status(403).json({
            success: false,
            message: "Accès administrateur refusé."
        });
    }

    req.admin = data.user;
    next();
}

// Route de test
app.get("/api/status", (req, res) => {
    res.json({
        success: true,
        message: "La Belle Orientation API fonctionne."
    });
});

// Enregistrement des demandes
app.post("/api/contacts", async (req, res) => {
    try {
        const {
            full_name,
            email,
            phone,
            country,
            education_level,
            service,
            message,
            consent
        } = req.body;

        if (
            !full_name ||
            !email ||
            !phone ||
            !country ||
            !education_level ||
            !service ||
            !message ||
            consent !== true
        ) {
            return res.status(400).json({
                success: false,
                message: "Veuillez remplir tous les champs obligatoires."
            });
        }

        const { data, error } = await supabase
            .from("contacts")
            .insert([{
                full_name,
                email,
                phone,
                country,
                education_level,
                service,
                message,
                consent
            }])
            .select()
            .single();

        if (error) {
            console.error("Supabase error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Impossible d'enregistrer votre demande."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Votre demande a été enregistrée.",
            contact: data
        });

    } catch (error) {
        console.error("Server error:", error);

        return res.status(500).json({
            success: false,
            message: "Une erreur interne est survenue."
        });
    }
});


// ========================================
// ROUTES ADMINISTRATEUR
// ========================================

// Récupérer toutes les demandes
app.get("/api/admin/contacts", verifyAdmin, async (req, res) => {
    const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Erreur récupération:", error.message);
        return res.status(500).json({ success: false });
    }

    res.json({ success: true, contacts: data });
});

// Modifier le statut d'une demande
app.patch("/api/admin/contacts/:id/status", verifyAdmin, async (req, res) => {
    const { status } = req.body;

    const allowedStatuses = ["Nouvelle", "En cours", "Terminée"];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Statut invalide."
        });
    }

    const { data, error } = await supabase
        .from("contacts")
        .update({ status })
        .eq("id", req.params.id)
        .select()
        .single();

    if (error) {
        console.error("Erreur modification:", error.message);
        return res.status(500).json({ success: false });
    }

    res.json({ success: true, contact: data });
});

// Supprimer une demande
app.delete("/api/admin/contacts/:id", verifyAdmin, async (req, res) => {
    const { error } = await supabase
        .from("contacts")
        .delete()
        .eq("id", req.params.id);

    if (error) {
        console.error("Erreur suppression:", error.message);
        return res.status(500).json({ success: false });
    }

    res.json({ success: true });
});

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
