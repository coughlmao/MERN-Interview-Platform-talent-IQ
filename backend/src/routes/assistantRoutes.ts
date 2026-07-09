import express, { Router, Request, Response } from "express";
import axios, { AxiosResponse } from "axios";
import crypto from "crypto";
import { IncomingMessage } from "http";

const router: Router = express.Router();

router.post("/ask", async (req: Request, res: Response): Promise<void> => {
  console.log("Assistant route hit");

  try {
    const pythonPublicUrl = process.env.PYTHON_SERVICE_URL;
    const secretKey = process.env.AI_SECRET_KEY;

    if (!pythonPublicUrl || !secretKey) {
      console.error(
        "Missing system environment configurations (URL or Secret Key).",
      );

      res.status(500).json({
        answer: "System configuration alignment missing.",
      });

      return;
    }


    const targetEndpoint = `${pythonPublicUrl}/api/graph/chat`;


    // Pre-warming request
    if (
      !req.body.chat_history ||
      req.body.chat_history.length === 0
    ) {
      axios
        .get(`${pythonPublicUrl}/health-ping`)
        .catch(() => {});

      res.status(200).json({
        answer: "AI microservice pre-warming initiated...",
      });

      return;
    }


    const timestamp = Date.now().toString();

    const stringifiedBody = JSON.stringify(req.body);


    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(timestamp + stringifiedBody)
      .digest("hex");



    /*
      SSE headers from Express to React
    */
    res.setHeader(
      "Content-Type",
      "text/event-stream",
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform",
    );

    res.setHeader(
      "Connection",
      "keep-alive",
    );

    res.setHeader(
      "X-Accel-Buffering",
      "no",
    );


    res.flushHeaders?.();



    const pythonResponse: AxiosResponse<IncomingMessage> =
      await axios({
        method: "POST",
        url: targetEndpoint,
        data: req.body,
        responseType: "stream",
        headers: {
          "X-Signature": signature,
          "X-Timestamp": timestamp,
        },
      });



    console.log(
      "Connected to AI stream",
    );


    pythonResponse.data.on(
      "data",
      (chunk) => {
        console.log(
          "AI chunk:",
          chunk.toString(),
        );
      },
    );


    pythonResponse.data.pipe(res);



    pythonResponse.data.on(
      "end",
      () => {
        console.log(
          "AI stream completed",
        );

        res.end();
      },
    );


    pythonResponse.data.on(
      "error",
      (error) => {
        console.error(
          "AI stream error:",
          error,
        );

        res.end();
      },
    );


    req.on(
      "close",
      () => {
        console.log(
          "Client closed connection",
        );

        pythonResponse.data.destroy();
      },
    );


  } catch (error: any) {

    console.error(
      "Assistant proxy failure:",
      error.message,
    );


    if (!res.headersSent) {
      res.status(500).json({
        error: "AI assistant unavailable",
      });
    } else {
      res.write(
        "data: AI assistant unavailable\n\n",
      );

      res.end();
    }
  }
});


export default router;