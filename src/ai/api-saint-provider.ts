import type { SaintAnswer, SaintAnswerProvider } from "./ask-saint";

export class ApiSaintProvider implements SaintAnswerProvider {
  constructor(private readonly endpoint = "/api/saints/ask") {}

  async askSaint(saintName: string, question: string): Promise<SaintAnswer> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ saintName, question }),
    });

    if (!response.ok) {
      throw new Error("No se pudo consultar la API real de santos.");
    }

    const payload = (await response.json()) as { text?: string };

    return {
      text: payload.text ?? "",
      source: "api",
    };
  }
}

