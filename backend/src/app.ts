import express from "express";
import cors from "cors";
// disponivel em http://localhost:3000/api/health
const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "OK",
    message: "API de Alfabetização funcionando!",
  });
});

export default app;
