import express from "express";
import { createApiRouter } from "@/api/index.js";

const app = express();

app.use(express.json());
app.use(createApiRouter());

export default app;
