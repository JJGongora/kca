import bcrypt from "bcryptjs";
import appError from "./appError.js";

const authHelper = {

    comparePass: async(plain, hashed) => {
        const compare = await bcrypt.compare(plain, hashed);
        return compare;
    }

}

export default authHelper;