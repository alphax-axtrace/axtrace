"use client";

import { Amplify } from "aws-amplify";
import outputs from "../../amplify_outputs.json";

let configured = false;

export default function AmplifyBootstrap() {
  if (!configured) {
    Amplify.configure(outputs);
    configured = true;
  }
  return null;
}