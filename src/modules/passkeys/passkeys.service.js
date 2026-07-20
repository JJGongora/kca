import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import { randomUUID } from "crypto";

const passkeys_services = {

    register: {
        generate_options: async(user) => {
            
        }
    }

};

export default passkeys_services;