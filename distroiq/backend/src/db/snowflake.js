const snowflake = require('snowflake-sdk');

let connection = null;

function getConnection() {
  if (connection) return Promise.resolve(connection);
  return new Promise((resolve, reject) => {
    const conn = snowflake.createConnection({
      account:   process.env.SNOWFLAKE_ACCOUNT,
      username:  process.env.SNOWFLAKE_USER,
      password:  process.env.SNOWFLAKE_PASSWORD,
      database:  process.env.SNOWFLAKE_DATABASE,
      warehouse: process.env.SNOWFLAKE_WAREHOUSE,
      schema:    process.env.SNOWFLAKE_SCHEMA,
      role:      process.env.SNOWFLAKE_ROLE,
    });
    conn.connect((err, c) => {
      if (err) return reject(err);
      connection = c;
      resolve(c);
    });
  });
}

async function query(sql, binds = []) {
  const conn = await getConnection();
  return new Promise((resolve, reject) => {
    conn.execute({
      sqlText: sql,
      binds,
      complete: (err, stmt, rows) => {
        if (err) return reject(err);
        resolve(rows);
      }
    });
  });
}

module.exports = { query, getConnection };
