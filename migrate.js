const knexConfig = require("./dist/knexfile");
const Knex = require("knex");

const env = process.env.NODE_ENV || "production";
const config = knexConfig.default[env] || knexConfig.default.production;

const db = Knex({
  ...config,
  migrations: { directory: "./dist/migrations" },
});

db.migrate
  .latest()
  .then(([batchNo, migrations]) => {
    if (migrations.length === 0) {
      console.log("[migrate] already up to date");
    } else {
      console.log(
        `[migrate] batch ${batchNo}: ran ${migrations.length} migration(s)`,
      );
    }
    return db.destroy();
  })
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(
      "[migrate] failed:",
      JSON.stringify(err, Object.getOwnPropertyNames(err)),
    );
    process.exit(1);
  });
