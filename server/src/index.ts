import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config({ override: true });

const port = Number(process.env.PORT) || 3001;
const app = createApp();

app.listen(port, () => {
  console.log(`Spoken English API listening on http://localhost:${port}`);
});
