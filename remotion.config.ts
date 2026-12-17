import { Config } from "@remotion/cli/config";

// Tuned for 8 GB RAM + Intel Core i5-1235U (prevents browser OOM during render)
Config.setConcurrency(2);
Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);
Config.setPublicDir("public");
