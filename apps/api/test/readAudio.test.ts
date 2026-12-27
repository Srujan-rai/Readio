import assert from "node:assert/strict";
import { test } from "node:test";
import { readAudio } from "../../../supabase/functions/_shared/http.ts";

const typeAfter = (type: string) => {
  const form = new FormData();
  form.set("audio", new File(["x"], "my-name.m4a", { type }));
  const { name, type: label } = readAudio(form);
  return [name, label];
};

test("phones and browsers name the same formats differently, but Sarvam gets names it knows", () => {
  for (const type of ["audio/m4a", "audio/x-m4a", "audio/mp4a-latm", "audio/mp4"]) assert.deepEqual(typeAfter(type), ["answer", "audio/mp4"]);
  for (const type of ["audio/webm;codecs=opus", "video/webm", "audio/webm"]) assert.deepEqual(typeAfter(type), ["answer", "audio/webm"]);
  assert.deepEqual(typeAfter("audio/mpeg"), ["answer", "audio/mpeg"]);
});

test("a file that is not sound is refused", () => {
  assert.throws(() => typeAfter("image/png"));
  assert.throws(() => typeAfter("video/mp4"));
});
