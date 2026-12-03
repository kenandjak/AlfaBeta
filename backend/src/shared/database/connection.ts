import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const configuracao = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 15_000,
    }
  : {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectionTimeoutMillis: 15_000,
    };

export const pool = new Pool(configuracao);

pool.on("error", (erro) => {
  console.error("Uma conexão ociosa com o banco foi encerrada:", erro.message);
});
