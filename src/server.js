const app = require('./app');
const { init, pool } = require('./db');
const { log } = require('./log');

const port = Number(process.env.PORT || 3000);

init()
  .then(() => {
    app.listen(port, () => log('info', `сервер запущен на порту ${port}`));
  })
  .catch(async (error) => {
    log('error', 'нет подключения к базе', { error: error.message });
    await pool.end();
    process.exit(1);
  });
