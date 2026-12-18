import { describe, expect, it } from "vitest";
import {
  computeScaledDimensions,
  estimateDataUrlBytes,
  MAX_LOGO_DIMENSION,
} from "../imageCompression";

describe("imageCompression utilities", () => {
  it("preserves dimensions already within maxDimension", () => {
    expect(computeScaledDimensions(300, 200, 512)).toEqual({
      width: 300,
      height: 200,
    });
  });

  it("scales landscape images down proportionally", () => {
    expect(computeScaledDimensions(2048, 1024, MAX_LOGO_DIMENSION)).toEqual({
      width: 512,
      height: 256,
    });
  });

  it("scales portrait images down proportionally", () => {
    expect(computeScaledDimensions(800, 1600, MAX_LOGO_DIMENSION)).toEqual({
      width: 256,
      height: 512,
    });
  });

  it("estimates decoded byte size of base64 data URLs", () => {
    const sample = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";
    const bytes = estimateDataUrlBytes(sample);
    expect(bytes).toBeGreaterThan(20);
    expect(bytes).toBeLessThan(60);
  });
});
