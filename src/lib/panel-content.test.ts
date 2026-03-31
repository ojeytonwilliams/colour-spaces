import { TOPICS } from "./panel-content.js";

const EXPECTED_TOPIC_COUNT = 6;
const MIN_SENTENCES = 2;
const SENTENCE_END = /[.!?]/g;

describe("panel-content", () => {
  it("exports the correct number of topics", () => {
    expect(TOPICS).toHaveLength(EXPECTED_TOPIC_COUNT);
  });

  it("every topic has a non-empty heading", () => {
    const topicsWithoutHeading = TOPICS.filter((t) => t.heading.length === 0);

    expect(topicsWithoutHeading).toHaveLength(0);
  });

  it("every topic body contains at least two sentences", () => {
    const shortTopics = TOPICS.filter(
      (t) => Array.from(t.body.matchAll(SENTENCE_END)).length < MIN_SENTENCES,
    );

    expect(shortTopics).toHaveLength(0);
  });
});
