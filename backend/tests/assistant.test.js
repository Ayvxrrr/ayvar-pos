import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { askAssistant, buildSystemPrompt } from "../src/services/geminiAssistant.js";
import { HttpError } from "../src/utils/api.js";

const originalFetch = globalThis.fetch;
const originalKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_MODEL;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalKey;
  if (originalModel === undefined) delete process.env.GEMINI_MODEL;
  else process.env.GEMINI_MODEL = originalModel;
});

test("el prompt incluye el rol y la pantalla actual", () => {
  const prompt = buildSystemPrompt({ role: "cashier", page: "/panel/ventas" });
  assert.match(prompt, /Rol actual del usuario: Cajero/);
  assert.match(prompt, /\/panel\/ventas/);
  assert.match(prompt, /SUNAT/);
});

test("sin GEMINI_API_KEY responde con error de configuración", async () => {
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(
    () => askAssistant({ message: "¿Cómo vendo?", role: "admin" }),
    error => error instanceof HttpError && error.status === 503 && /GEMINI_API_KEY/.test(error.message)
  );
});

test("consulta a Gemini con contexto, historial y clave en cabecera", async () => {
  process.env.GEMINI_API_KEY = "clave-de-prueba";
  process.env.GEMINI_MODEL = "gemini-2.5-flash";
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: "Ve a **Ventas** y pulsa " }, { text: "Nuevo." }] } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  const result = await askAssistant({
    message: "¿Cómo empiezo?",
    history: [{ role: "user", text: "Hola" }, { role: "assistant", text: "Hola, ¿en qué te ayudo?" }],
    role: "admin",
    page: "/panel/ventas",
  });

  assert.equal(result.reply, "Ve a **Ventas** y pulsa Nuevo.");
  assert.equal(result.model, "gemini-2.5-flash");
  assert.equal(captured.url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent");
  assert.equal(captured.options.method, "POST");
  assert.equal(captured.options.headers["x-goog-api-key"], "clave-de-prueba");
  assert.doesNotMatch(captured.url, /clave-de-prueba/);
  const body = JSON.parse(captured.options.body);
  assert.match(body.systemInstruction.parts[0].text, /Rol actual del usuario: Administrador/);
  assert.deepEqual(body.contents.map(item => item.role), ["user", "model", "user"]);
  assert.equal(body.contents[2].parts[0].text, "¿Cómo empiezo?");
  assert.equal(body.generationConfig.maxOutputTokens, 700);
});

test("errores de cuota de Gemini se traducen a 429", async () => {
  process.env.GEMINI_API_KEY = "clave-de-prueba";
  globalThis.fetch = async () => new Response("{}", { status: 429 });
  const originalError = console.error;
  console.error = () => {};
  try {
    await assert.rejects(
      () => askAssistant({ message: "Hola", role: "cashier" }),
      error => error instanceof HttpError && error.status === 429
    );
  } finally {
    console.error = originalError;
  }
});

test("respuesta vacía de Gemini se informa como error 502", async () => {
  process.env.GEMINI_API_KEY = "clave-de-prueba";
  globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [] }), { status: 200 });
  const originalError = console.error;
  console.error = () => {};
  try {
    await assert.rejects(
      () => askAssistant({ message: "Hola", role: "cashier" }),
      error => error instanceof HttpError && error.status === 502
    );
  } finally {
    console.error = originalError;
  }
});
