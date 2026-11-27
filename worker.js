
import { createClient } from "@supabase/supabase-js";

// ========================================
// CONFIGURATION
// ========================================

const ALLOWED_ORIGINS = [
    "https://la-belle-orientation.zakariabaalla99.workers.dev",
    "http://127.0.0.1:5500",
    "http://localhost:5500"
];

function corsHeaders(request) {
    const origin = request.headers.get("Origin");
    const headers = {
        "Vary": "Origin",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    if (origin && ALLOWED_ORIGINS.includes(origin)) {
        headers["Access-Control-Allow-Origin"] = origin;
    }

    return headers;
}

function jsonResponse(request, data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...corsHeaders(request)
        }
    });
}

// ========================================
// SUPABASE
// ========================================

function getSupabase(env) {
    if (
        !env.SUPABASE_URL ||
        !env.SUPABASE_SECRET_KEY
    ) {
        throw new Error("Configuration Supabase manquante.");
    }

    return createClient(
        env.SUPABASE_URL,
        env.SUPABASE_SECRET_KEY,
        {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false
            }
        }
    );
}

// ========================================
// ADMIN AUTHENTICATION
// ========================================

async function verifyAdmin(request, supabase, env) {
    const authHeader = request.headers.get("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return {
            error: jsonResponse(request, {
                success: false,
                message: "Authentification requise."
            }, 401)
        };
    }

    if (!env.ADMIN_USER_ID) {
        return {
            error: jsonResponse(request, {
                success: false,
                message: "Configuration administrateur manquante."
            }, 500)
        };
    }

    const token = authHeader.split(" ")[1];

    const { data, error } = await supabase.auth.getUser(token);

    if (
        error ||
        !data.user ||
        data.user.id !== env.ADMIN_USER_ID
    ) {
        return {
            error: jsonResponse(request, {
                success: false,
                message: "Accès administrateur refusé."
            }, 403)
        };
    }

    return { user: data.user };
}

// ========================================
// MAIN WORKER
// ========================================

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname;
        const method = request.method;

        try {
            // Préparation des requêtes CORS
            if (method === "OPTIONS") {
                return new Response(null, {
                    status: 204,
                    headers: corsHeaders(request)
                });
            }

            // Routes API
            if (path.startsWith("/api/")) {

                // Vérifier la disponibilité de l'API
                if (path === "/api/status" && method === "GET") {
                    return jsonResponse(request, {
                        success: true,
                        message: "La Belle Orientation API fonctionne."
                    });
                }

                const supabase = getSupabase(env);

                // Enregistrer une demande de contact
                if (path === "/api/contacts" && method === "POST") {
                    let body;

                    try {
                        body = await request.json();
                    } catch {
                        return jsonResponse(request, {
                            success: false,
                            message: "Données JSON invalides."
                        }, 400);
                    }

                    const {
                        full_name,
                        email,
                        phone,
                        country,
                        education_level,
                        service,
                        message,
                        consent
                    } = body;

                    if (
                        typeof full_name !== "string" || !full_name.trim() ||
                        typeof email !== "string" || !email.trim() ||
                        typeof phone !== "string" || !phone.trim() ||
                        typeof country !== "string" || !country.trim() ||
                        typeof education_level !== "string" || !education_level.trim() ||
                        typeof service !== "string" || !service.trim() ||
                        typeof message !== "string" || !message.trim() ||
                        consent !== true
                    ) {
                        return jsonResponse(request, {
                            success: false,
                            message: "Veuillez remplir tous les champs obligatoires."
                        }, 400);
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
                        console.error("Erreur Supabase:", error.message);

                        return jsonResponse(request, {
                            success: false,
                            message: "Impossible d'enregistrer votre demande."
                        }, 500);
                    }

                    return jsonResponse(request, {
                        success: true,
                        message: "Votre demande a été enregistrée.",
                        contact: data
                    }, 201);
                }

                // Récupérer toutes les demandes (administrateur)
                if (path === "/api/admin/contacts" && method === "GET") {
                    const auth = await verifyAdmin(request, supabase, env);

                    if (auth.error) return auth.error;

                    const { data, error } = await supabase
                        .from("contacts")
                        .select("*")
                        .order("created_at", { ascending: false });

                    if (error) {
                        console.error("Erreur récupération:", error.message);

                        return jsonResponse(request, {
                            success: false,
                            message: "Impossible de récupérer les demandes."
                        }, 500);
                    }

                    return jsonResponse(request, {
                        success: true,
                        contacts: data
                    });
                }

                // Modifier le statut d'une demande
                const statusMatch = path.match(
                    /^\/api\/admin\/contacts\/([^/]+)\/status$/
                );

                if (statusMatch && method === "PATCH") {
                    const auth = await verifyAdmin(request, supabase, env);

                    if (auth.error) return auth.error;

                    let body;

                    try {
                        body = await request.json();
                    } catch {
                        return jsonResponse(request, {
                            success: false,
                            message: "Données JSON invalides."
                        }, 400);
                    }

                    const allowedStatuses = [
                        "Nouvelle",
                        "En cours",
                        "Terminée"
                    ];

                    if (!allowedStatuses.includes(body.status)) {
                        return jsonResponse(request, {
                            success: false,
                            message: "Statut invalide."
                        }, 400);
                    }

                    const { data, error } = await supabase
                        .from("contacts")
                        .update({ status: body.status })
                        .eq("id", statusMatch[1])
                        .select()
                        .single();

                    if (error) {
                        console.error("Erreur modification:", error.message);

                        return jsonResponse(request, {
                            success: false,
                            message: "Impossible de modifier le statut."
                        }, 500);
                    }

                    return jsonResponse(request, {
                        success: true,
                        contact: data
                    });
                }

                // Supprimer une demande
                const deleteMatch = path.match(
                    /^\/api\/admin\/contacts\/([^/]+)$/
                );

                if (deleteMatch && method === "DELETE") {
                    const auth = await verifyAdmin(request, supabase, env);

                    if (auth.error) return auth.error;

                    const { error } = await supabase
                        .from("contacts")
                        .delete()
                        .eq("id", deleteMatch[1]);

                    if (error) {
                        console.error("Erreur suppression:", error.message);

                        return jsonResponse(request, {
                            success: false,
                            message: "Impossible de supprimer la demande."
                        }, 500);
                    }

                    return jsonResponse(request, {
                        success: true
                    });
                }

                return jsonResponse(request, {
                    success: false,
                    message: "Route API introuvable."
                }, 404);
            }

            // Servir le site web (HTML, CSS, JavaScript, images...)
            return env.ASSETS.fetch(request);

        } catch (error) {
            console.error("Erreur Worker:", error.message);

            return jsonResponse(request, {
                success: false,
                message: "Une erreur interne est survenue."
            }, 500);
        }
    }
};
