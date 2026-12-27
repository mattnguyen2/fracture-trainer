import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const learn = readFileSync("src/app/learn/LearnSession.tsx", "utf8");

describe("View case", () => {
  it("is offered on every Learn question, with the whole history", () => {
    expect(learn).toContain('{flow.phase === "question" && <ViewCase history={c.history} films={films} />}');
  });

  it("never marks the key words before the answer", () => {
    expect(readFileSync("src/components/ViewCase.tsx", "utf8")).not.toMatch(/keyInfo/i);
  });
});
