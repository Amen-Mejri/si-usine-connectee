-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS utilisateurs (
    id INT AUTO_INCREMENT PRIMARY KEY,

    username VARCHAR(50) NOT NULL UNIQUE,

    password_hash VARCHAR(255) NOT NULL,

    role ENUM('admin', 'user') NOT NULL DEFAULT 'user',

    enabled BOOLEAN NOT NULL DEFAULT TRUE,

    -- Version utilisée pour invalider les anciennes sessions
    session_version INT UNSIGNED NOT NULL DEFAULT 1,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- Table des automates industriels
CREATE TABLE IF NOT EXISTS automates (
    id INT AUTO_INCREMENT PRIMARY KEY,

    nom VARCHAR(100) NOT NULL UNIQUE,

    adresse_ip VARCHAR(45) NOT NULL,

    port INT NOT NULL DEFAULT 502,

    description VARCHAR(255),

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_automates_adresse_port
        UNIQUE (adresse_ip, port)
);


-- Table de configuration des variables à surveiller
CREATE TABLE IF NOT EXISTS variables (
    id INT AUTO_INCREMENT PRIMARY KEY,

    automate_id INT NOT NULL,

    nom VARCHAR(100) NOT NULL,

    unit_id INT NOT NULL DEFAULT 1,

    type_registre ENUM(
        'holding_register',
        'input_register',
        'coil',
        'discrete_input'
    ) NOT NULL DEFAULT 'holding_register',

    adresse_registre INT NOT NULL,

    frequence INT NOT NULL DEFAULT 5,

    unite VARCHAR(20),

    -- Paramètres de conversion de la valeur brute
    -- Valeur physique = Valeur brute × Facteur + Décalage

    facteur_echelle DOUBLE NOT NULL DEFAULT 1,

    decalage DOUBLE NOT NULL DEFAULT 0,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_variables_automate
        FOREIGN KEY (automate_id)
        REFERENCES automates(id)
        ON DELETE RESTRICT
);


-- Table d'historisation des mesures
CREATE TABLE IF NOT EXISTS mesures (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    variable_id INT NOT NULL,

    valeur DOUBLE NOT NULL,

    horodatage DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_mesures_variable
        FOREIGN KEY (variable_id)
        REFERENCES variables(id)
        ON DELETE RESTRICT,

    INDEX idx_variable_horodatage (variable_id, horodatage)
);