import { describe, expect, it } from "vitest";
import { cloudinarySignature } from "@/server/media/cloudinary";
import { createMediaStorage } from "@/server/media";

describe("cloudinarySignature", () => {
  it("matches Cloudinary's documented example", () => {
    const signature = cloudinarySignature(
      { timestamp: 1315060510, public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" },
      "abcd",
    );
    expect(signature).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("ignores file, api_key, resource_type, cloud_name and empty values", () => {
    const base = cloudinarySignature({ timestamp: 1, folder: "x" }, "s");
    expect(
      cloudinarySignature({ timestamp: 1, folder: "x", file: "f", api_key: "k", resource_type: "image", cloud_name: "c", tags: "" }, "s"),
    ).toBe(base);
  });
});

describe("createMediaStorage", () => {
  it("is not configured without Cloudinary credentials", () => {
    expect(createMediaStorage({}).configured).toBe(false);
  });

  it("is configured with all three Cloudinary values", () => {
    expect(
      createMediaStorage({ CLOUDINARY_CLOUD_NAME: "c", CLOUDINARY_API_KEY: "k", CLOUDINARY_API_SECRET: "s" }).configured,
    ).toBe(true);
  });

  it("refuses the fake storage in production", () => {
    expect(() => createMediaStorage({ MEDIA_STORAGE: "fake", NODE_ENV: "production" })).toThrow(/fake media storage/i);
  });

  it("signs an image upload with folder, allowed formats and timestamp", () => {
    const storage = createMediaStorage({ CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "sec" });
    const { uploadUrl, fields } = storage.signUpload("image");
    expect(uploadUrl).toBe("https://api.cloudinary.com/v1_1/demo/image/upload");
    expect(fields).toMatchObject({ api_key: "key", folder: "portfolio/image", allowed_formats: "jpg,jpeg,png,webp,avif" });
    const { signature, api_key: _k, ...signed } = fields;
    expect(signature).toBe(cloudinarySignature(signed, "sec"));
  });
});
