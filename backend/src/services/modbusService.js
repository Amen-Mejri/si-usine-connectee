
const ModbusRTU = require("modbus-serial");

/* ==============================
   Lecture d'une variable Modbus
   ============================== */

async function lireVariable(variable) {

    const client = new ModbusRTU();

    try {

        // Configuration du délai de réponse
        client.setTimeout(3000);

        // Connexion à l'automate
        await client.connectTCP(variable.adresse_ip, {
            port: Number(variable.port)
        });

        // Identification de l'automate
        client.setID(Number(variable.unit_id));

        const adresse = Number(variable.adresse_registre);

        let resultat;

        // Lecture selon le type de registre
        switch (variable.type_registre) {

            case "holding_register":
                resultat = await client.readHoldingRegisters(
                    adresse, 1
                );
                break;

            case "input_register":
                resultat = await client.readInputRegisters(
                    adresse, 1
                );
                break;

            case "coil":
                resultat = await client.readCoils(
                    adresse, 1
                );
                break;

            case "discrete_input":
                resultat = await client.readDiscreteInputs(
                    adresse, 1
                );
                break;

            default:
                throw new Error(
                    "Type de registre Modbus non supporté."
                );
        }

        // Conversion de la valeur en nombre
        return Number(resultat.data[0]);

    } catch (error) {

        throw new Error(
            `Erreur Modbus (${variable.nom}) : ${error.message}`
        );

    } finally {

        // Fermeture de la connexion
        if (client.isOpen) {
            client.close();
        }
    }
}

module.exports = {
    lireVariable
};
