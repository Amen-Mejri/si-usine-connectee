
const express = require("express");
const path = require("path");
const session = require("express-session");
const helmet = require("helmet");
const pool = require("./config/database");

const authRoutes = require("./routes/authRoutes");
const automateRoutes = require("./routes/automateRoutes");
const variableRoutes = require("./routes/variableRoutes");
const mesureRoutes = require("./routes/mesureRoutes");
const userRoutes = require("./routes/userRoutes");

const { demarrerAcquisition } = require("./services/acquisitionService");

const app = express();
const PORT = 3000;

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET doit être défini dans .env");
}


// Configuration du reverse proxy Nginx

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}


// Désactivation de l'identification du serveur Express

app.disable("x-powered-by");


// Configuration des en-têtes de sécurité

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "blob:"],
                fontSrc: ["'self'", "data:"],
                connectSrc: ["'self'"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                upgradeInsecureRequests: null,
            },
        },

        // Application accessible en HTTP sur le réseau local

        strictTransportSecurity: false,

        // Compatibilité avec le déploiement HTTP local

        crossOriginOpenerPolicy: false,
        originAgentCluster: false,
    })
);


// Middleware pour les requêtes JSON

app.use(express.json({ limit: "100kb" }));


// Configuration des sessions

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,

        cookie: {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 2,
        },
    })
);


// Routes API

app.use("/api/auth", authRoutes);
app.use("/api/automates", automateRoutes);
app.use("/api/variables", variableRoutes);
app.use("/api/mesures", mesureRoutes);
app.use("/api/users", userRoutes);


// Fichiers du frontend

app.use(express.static(path.join(__dirname, "../../frontend")));


// Vérification du serveur Express

app.get("/api/health", (req, res) => {

    res.json({
        status: "ok",
        message: "SI de l'Usine Connectée API is running",
    });
});


// Vérification de la connexion MariaDB

app.get("/api/health/database", async (req, res) => {

    try {

        const rows = await pool.query("SELECT 1 AS connected");

        res.json({
            status: "ok",
            database: "connected",
            result: rows[0].connected,
        });

    } catch (error) {

        console.error("Erreur MariaDB :", error.message);

        res.status(500).json({
            status: "error",
            database: "disconnected",
        });
    }
});


// Gestion centralisée des erreurs

app.use((error, req, res, next) => {

    if (error.type === "entity.too.large") {

        return res.status(413).json({
            message: "La taille de la requête est trop importante.",
        });
    }

    if (error.type === "entity.parse.failed") {

        return res.status(400).json({
            message: "Le format JSON de la requête est invalide.",
        });
    }

    console.error("Erreur serveur :", error.message);

    res.status(500).json({
        message: "Une erreur interne est survenue.",
    });
});


// Démarrage du serveur

app.listen(PORT, () => {

    console.log(
        `Server running at http://localhost:${PORT}`
    );

    demarrerAcquisition();
});
