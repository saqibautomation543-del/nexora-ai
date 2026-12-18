import { NextRequest, NextResponse } from "next/server";
import { validateVideoUrl } from "@/lib/videoSecurity";
import { detectYtDlp, runYtDlp } from "@/lib/pythonExec";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const check = validateVideoUrl(body?.url);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const engine = await detectYtDlp();
    if (!engine) {
      return NextResponse.json(
        {
          error:
            "Video engine unavailable on this host: yt-dlp is not installed. This is expected on serverless previews (e.g. Vercel). Run Nexora locally with yt-dlp installed to inspect and download videos.",
          engineAvailable: false,
        },
        { status: 503 }
      );
    }

    const { stdout } = await runYtDlp(
      [
        "--dump-single-json",
        "--no-playlist",
        "--no-warnings",
        "--no-check-certificates",
        "--geo-bypass",
        "--user-agent",
        USER_AGENT,
        check.url,
      ],
      { timeout: 35000, maxBuffer: 15 * 1024 * 1024 }
    );

    const info = JSON.parse(stdout);
    const dur = typeof info.duration === "number" ? Math.round(info.duration) : null;
    const mins = dur !== null ? Math.floor(dur / 60) : null;
    const secs = dur !== null ? dur % 60 : null;

    return NextResponse.json({
      title: info.title || "Untitled Video",
      uploader: info.uploader || info.channel || info.creator || "Unknown Creator",
      platform: info.extractor_key || "Video Platform",
      thumbnail: info.thumbnail || null,
      durationSeconds: dur,
      durationFormatted:
        mins !== null && secs !== null ? `${mins}:${String(secs).padStart(2, "0")}` : null,
      viewCount: typeof info.view_count === "number" ? info.view_count : null,
      likeCount: typeof info.like_count === "number" ? info.like_count : null,
      commentCount: typeof info.comment_count === "number" ? info.comment_count : null,
      description: typeof info.description === "string" ? info.description.slice(0, 400) : null,
      webpageUrl: info.webpage_url || check.url,
      engineAvailable: true,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to inspect video URL.";
    const stderr =
      err && typeof err === "object" && "stderr" in err
        ? String((err as { stderr: unknown }).stderr)
        : "";
    const combined = `${message}\n${stderr}`;
    const friendly =
      combined.includes("Sign in") || combined.includes("login") || combined.includes("Private video")
        ? "This video requires platform login or is private. Nexora AI only supports publicly accessible videos."
        : combined.includes("ENGINE_UNAVAILABLE")
          ? "Video engine unavailable on this host: yt-dlp is not installed."
          : "Could not retrieve metadata for this URL. Ensure the video is public and try again.";
    return NextResponse.json({ error: friendly }, { status: 400 });
  }
}
