import { NextResponse } from "next/server";

export const runtime = "nodejs";

type OcrSpaceResponse = {
  IsErroredOnProcessing?: boolean;
  ErrorMessage?: string | string[];
  ParsedResults?: Array<{
    ParsedText?: string;
  }>;
};

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("image");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Upload an image to extract text." }, { status: 400 });
  }

  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Only image uploads are supported for OCR." }, { status: 400 });
  }

  const apiKey = process.env.OCR_SPACE_API_KEY || "helloworld";
  const ocrFormData = new FormData();
  ocrFormData.append("file", file, file.name || "truthlens-upload.png");
  ocrFormData.append("language", "eng");
  ocrFormData.append("isOverlayRequired", "false");
  ocrFormData.append("scale", "true");
  ocrFormData.append("OCREngine", "2");

  try {
    const response = await fetch("https://api.ocr.space/parse/image", {
      method: "POST",
      headers: {
        apikey: apiKey
      },
      body: ocrFormData
    });

    const data = (await response.json()) as OcrSpaceResponse;
    const errorMessage = Array.isArray(data.ErrorMessage) ? data.ErrorMessage.join(" ") : data.ErrorMessage;

    if (!response.ok || data.IsErroredOnProcessing) {
      throw new Error(errorMessage || "Online OCR could not process that image.");
    }

    const text = data.ParsedResults?.map((result) => result.ParsedText || "").join("\n").trim() || "";

    if (!text) {
      return NextResponse.json({ error: "No readable text was found in that image." }, { status: 422 });
    }

    return NextResponse.json({ text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Online OCR failed.";

    return NextResponse.json(
      {
        error: `${message} Add OCR_SPACE_API_KEY to .env.local if the public test key is rate-limited.`
      },
      { status: 500 }
    );
  }
}
