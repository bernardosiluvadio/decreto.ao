import test from "node:test";
import assert from "node:assert/strict";
import { getNvidiaModel } from "./ai-provider-router.mjs";

test("uses a currently catalogued NVIDIA hosted model by default", () => {
  assert.equal(getNvidiaModel({}), "nvidia/nemotron-3-super-120b-a12b");
});

test("allows an explicit NVIDIA model override", () => {
  assert.equal(getNvidiaModel({ NVIDIA_MODEL: "custom/model-id" }), "custom/model-id");
});
