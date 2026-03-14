const userModel = {

    getLoginUser: async(db, username) => {
        const query = `
            SELECT 
                Persons.PreferredName,
                Users.ID,
                Users.AccessLevel,
                Users.Permissions,
                Users.Username,
                Users.Password,
                Users.PasswordReset                
            FROM Persons, Users
            WHERE
                Users.Username LIKE ? OR Users.userEmail LIKE ?
                AND Persons.ID = Users.ID
        `;
        
        const [rows] = await db.query(query, [username, username]);
        return rows;
    },

    getUser: async(db, userId) => {
        const query = `
            SELECT
                ID, AccessLevel, Permissions, PasswordReset, LastLogin, userEmail, notificationsSubscription
            FROM Users
            WHERE ID = ?
        `;
        const [rows] = await db.query(query, [userId]);
        return rows;
    },

};

export default userModel;