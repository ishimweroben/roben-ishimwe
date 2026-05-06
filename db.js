
const mysql = require('mysql2/promise');

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'event_management_db',
});


db.getConnection()
    .then(connection => {
        console.log("Connected to MYSQL👌👌👌👌");
        connection.release(); 
    })
    .catch(err => {
        console.error("Error in your connection:", err);
    });

module.exports = db;