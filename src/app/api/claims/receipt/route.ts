export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AX_AWS_REGION  || "ap-southeast-1",
  })
);
const s3 = new S3Client({});

const TABLE = process.env.AX_CLAIMS_CASES_TABLE || "CLAIMS_CASES";

export async function GET(req: Request) {

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  /**
   * 1️⃣ read claim
   */
  const res = await ddb.send(
    new GetCommand({
      TableName: TABLE,
      Key: { id },
    })
  );

  const claim = res.Item;

  if (!claim || !claim.receiptBucket || !claim.receiptS3Key) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  /**
   * 2️⃣ generate signed url
   */
  const command = new GetObjectCommand({
    Bucket: claim.receiptBucket,
    Key: claim.receiptS3Key,
  });

  const url = await getSignedUrl(s3, command, {
    expiresIn: 60 * 10,
  });

  /**
   * 3️⃣ redirect
   */
  return NextResponse.redirect(url);
}