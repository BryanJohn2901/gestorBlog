const crypto = require("crypto");
const session = require("express-session");
const SequelizeStore = require("connect-session-sequelize")(session.Store);
const connection = require("../database/database");
const { isProduction } = require("../config/env");

const TWO_HOURS = 1000 * 60 * 60 * 2;

// Sessões no banco: sobrevivem a reinícios do servidor
const store = new SequelizeStore({
    db: connection,
    tableName: "sessions",
    expiration: TWO_HOURS,
    checkExpirationInterval: 1000 * 60 * 15
});

const middleware = session({
    name: "gp.sid",
    secret: process.env.SESSION_SECRET || crypto.randomBytes(48).toString("hex"),
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        maxAge: TWO_HOURS
    }
});

module.exports = { middleware, store };
