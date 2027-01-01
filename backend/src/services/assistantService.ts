import type { Request, Response } from "express";
import axios, { type AxiosResponse } from "axios";
import crypto from "crypto";
import type { IncomingMessage } from "http";

import AppError from "../errors/AppError.js";
import ENV from "../lib/env.js";
import logger from "../lib/logger.js";
import { assistantAskSchema, parseBody } from "../lib/validation.js";

const MAX_STREAM_BYTES = 1_000_000;

const flushResponse = (res: Response) => (res as Response & { flush?: () => void }).flush?.();

const formatSseEvent = (payload: string): string => {
  const normalizedPayload = payload
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => `data: ${line}`)
    .join("\n");

  return `${normalizedPayload}\n\n`;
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

    const upstream = pythonResponse.data;

    if (res.writableEnded || res.destroyed) {
      upstream.destroy();
      return;
    }

    let upstreamLooksLikeSse = false;
    let upstreamBuffer = "";
    let upstreamEnded = false;
    let forwardedBytes = 0;
    let paused = false;
    let clientDisconnected = false;
    const queue: string[] = [];

    const pump = () => {
      if (paused || clientDisconnected) return;

      while (queue.length > 0) {
        if (!res.write(queue.shift()!)) {
          paused = true;
          upstream.pause();
          return;
        }

        flushResponse(res);
      }

      if (upstreamEnded) {
        res.end();
      }
    };

    const enqueue = (payload: string) => {
      forwardedBytes += Buffer.byteLength(payload);

      if (forwardedBytes > MAX_STREAM_BYTES) {
        queue.push(formatSseEvent("AI assistant response too large."));
        pump();
        res.end();
        upstream.destroy();
        return;
      }

      queue.push(formatSseEvent(payload));
      pump();
    };

    const processFrame = (frame: string) => {
      const payloadLines = frame
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.replace(/^data:\s*/, ""));

      if (payloadLines.length > 0) {
        enqueue(payloadLines.join("\n"));
      }
    };

    res.on("drain", () => {
      if (paused) {
        paused = false;
        upstream.resume();
      }

      pump();
    });

    res.on("close", () => {
      clientDisconnected = true;

      if (!res.writableEnded) {
        upstream.destroy();
      }
    });

    upstream.on("data", (chunk) => {
      if (clientDisconnected) return;

      const chunkText = chunk.toString("utf8");

      if (!upstreamLooksLikeSse && looksLikeSseChunk(chunkText)) {
        upstreamLooksLikeSse = true;
      }

      if (!upstreamLooksLikeSse) {
        enqueue(chunkText);
        return;
      }

      upstreamBuffer += chunkText;

      const frames = upstreamBuffer.split("\n\n");
      upstreamBuffer = frames.pop() ?? "";

      for (const frame of frames) {
        if (clientDisconnected) return;

        processFrame(frame);
      }
    });

    upstream.on("end", () => {
      if (clientDisconnected) return;

      upstreamEnded = true;

      if (upstreamLooksLikeSse && upstreamBuffer.trim()) {
        processFrame(upstreamBuffer);
        upstreamBuffer = "";
      }

      enqueue("done");
      pump();
    });

    upstream.on("error", (error) => {
      logger.error({ err: error, path: req.originalUrl }, "AI stream error");

      if (clientDisconnected) return;

      enqueue("AI assistant unavailable");
      res.end();
    });

    upstream.on("close", () => {
      if (!res.writableEnded) {
        res.end();
      }
    });
  } catch (error) {
    if (error instanceof AppError) {
      logger.warn({ err: error, path: req.originalUrl }, "Assistant request rejected");

      if (!res.headersSent) {
        res.status(error.statusCode).json({ error: error.message });
      } else {
        res.end();
      }

      return;
    }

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
