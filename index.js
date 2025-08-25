import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { sequelize, initModels } from './models/index.js';
import apiRouter from './routes/api.js';

dotenv.config();
const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({limit: '10mb'}));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Static frontend
app.use('/', express.static(path.join(__dirname, '..', 'web')));

// API
app.use('/api', apiRouter);

// Health
app.get('/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 8080;

(async () => {
  try {
    await initModels();
    await sequelize.authenticate();
    await sequelize.sync();
    const admin = await (await import('./models/User.js')).default.findOne({ where: { role: 'admin' } });
    if (!admin) {
      const { seedAdmin } = await import('./scripts/initdb.js');
      await seedAdmin();
      console.log('Admin seed creado');
    }
    app.listen(PORT, () => console.log(`Servidor iniciado en puerto ${PORT}`));
  } catch (err) {
    console.error('Error al iniciar:', err);
    process.exit(1);
  }
})();
