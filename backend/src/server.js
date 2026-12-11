const express = require("express");
const path = require("path");
const session = require("express-session");
const pool = require("./config/database");

const authRoutes = require("./routes/authRoutes");
const variableRoutes = require("./routes/variableRoutes");
const mesureRoutes = require("./routes/mesureRoutes");
const userRoutes = require("./routes/userRoutes");

const { demarrerAcquisition } = require("./services/acquisitionService");

const app = express();
const PORT = 3000;

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET doit être défini dans .env");
}


// Middleware pour les requêtes JSON

app.use(express.json());


// Configuration des sessions

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: false, // Développement local HTTP uniquement
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 2, // 2 heures
        },
    }),
);


// Routes API

app.use("/api/auth", authRoutes);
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

    console.error("Erreur serveur :", error);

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