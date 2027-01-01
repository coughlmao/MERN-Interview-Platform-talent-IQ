import type { Request, Response } from "express";
import axios, { AxiosResponse } from "axios";
import crypto from "crypto";
import { IncomingMessage } from "http";

import ENV from "../lib/env.js";
import logger from "../lib/logger.js";
import { assistantAskSchema, parseBody } from "../lib/validation.js";

const flushResponse = (res: Response) => (res as Response & { flush?: () => void }).flush?.();

const writeSseEvent = (res: Response, payload: string) => {
  const normalizedPayload = payload
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => `data: ${line}`)
    .join("\n");

  res.write(`${normalizedPayload}\n\n`);
};

const looksLikeSseChunk = (chunkText: string) =>
  /(^|\n)data:\s*/.test(chunkText) || chunkText.includes("\n\n") || chunkText.includes("event:");

export async function handleAssistantAsk(req: Request, res: Response): Promise<void> {
  try {
    const pythonPublicUrl = ENV.PYTHON_SERVICE_URL;
    const secretKey = ENV.AI_SECRET_KEY;

    if (!pythonPublicUrl || !secretKey) {
      res.status(503).json({
        error: "AI assistant is not configured.",
      });
      return;
    }

    const body = parseBody(assistantAskSchema, req.body);

    const targetEndpoint = `${pythonPublicUrl}/api/graph/chat`;

    // Pre-warming request
    if (!body.chat_history || body.chat_history.length === 0) {
      axios.get(`${pythonPublicUrl}/health-ping`, { timeout: 3000 }).catch(() => {});

      res.status(200).json({
        answer: "AI microservice pre-warming initiated...",
      });

      return;
    }

    const timestamp = Date.now().toString();
    const stringifiedBody = JSON.stringify(body);

    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(timestamp + stringifiedBody)
      .digest("hex");

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders?.();

    const pythonResponse: AxiosResponse<IncomingMessage> = await axios({
      method: "POST",
      url: targetEndpoint,
      data: body,
      responseType: "stream",
      timeout: 30000,
      headers: {
        "X-Signature": signature,
        "X-Timestamp": timestamp,
      },
    });

    logger.info({ path: req.originalUrl }, "Connected to AI stream");

    let upstreamLooksLikeSse = false;
    let upstreamBuffer = "";

    pythonResponse.data.on("data", (chunk) => {
      const chunkText = chunk.toString("utf8");

      if (!upstreamLooksLikeSse && looksLikeSseChunk(chunkText)) {
        upstreamLooksLikeSse = true;
      }

      if (!upstreamLooksLikeSse) {
        writeSseEvent(res, chunkText);
        flushResponse(res);
        return;
      }

      upstreamBuffer += chunkText;

      const frames = upstreamBuffer.split("\n\n");
      upstreamBuffer = frames.pop() ?? "";

      for (const frame of frames) {
        const payloadLines = frame
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.replace(/^data:\s*/, ""));

        if (payloadLines.length > 0) {
          writeSseEvent(res, payloadLines.join("\n"));
        }
      }

      flushResponse(res);
    });

    pythonResponse.data.on("end", () => {
      if (upstreamLooksLikeSse && upstreamBuffer.trim()) {
        const payloadLines = upstreamBuffer
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.replace(/^data:\s*/, ""));

        if (payloadLines.length > 0) {
          writeSseEvent(res, payloadLines.join("\n"));
        }
      }

      writeSseEvent(res, "done");

      logger.info({ path: req.originalUrl }, "AI stream completed");
      res.end();
    });

    pythonResponse.data.on("error", (error) => {
      logger.error({ err: error, path: req.originalUrl }, "AI stream error");
      writeSseEvent(res, "AI assistant unavailable");
      res.end();
    });

    req.on("close", () => {
      logger.info({ path: req.originalUrl }, "Client closed connection");
      pythonResponse.data.destroy();
    });
  } catch (error) {
    logger.error({ err: error, path: req.originalUrl }, "Assistant proxy failure");

    if (!res.headersSent) {
      res.status(500).json({
        error: "AI assistant unavailable",
      });
    } else {
      res.write("data: AI assistant unavailable\n\n");
      res.end();
    }
  }
}
