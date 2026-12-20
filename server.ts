import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  getCuratedPlaylistById,
  pickThumbnailForSubject,
  searchCuratedPlaylists,
} from './server/fallbackPlaylists.ts';
import {
  generateQuizWithGemini,
  parseSyllabusWithGemini,
  summarizeTopicWithGemini,
} from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16mb' }));

// Parse ISO 8601 YouTube duration (e.g. PT1H2M15S) into readable MM:SS or H:MM:SS
function formatIsoDuration(iso?: string): string {
  if (!iso) return '12:00';
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return '12:00';
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      message: 'Gemini API key is not configured yet. Please check Settings > Secrets.',
    };
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached briefly. Please wait a few seconds and try again.',
    };
  }
  return {
    status: 500,
    message: msg.slice(0, 260) || 'Failed to process AI request.',
  };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY && process.env.YOUTUBE_API_KEY.trim().length > 5),
  });
});

const parseSyllabusSchema = z.object({
  text: z.string().max(35000).optional(),
  fileBase64: z.string().max(14_000_000).optional(),
  fileMimeType: z
    .enum(['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
    .optional(),
  branch: z.string().max(80).optional(),
  year: z.string().max(30).optional(),
  semester: z.string().max(30).optional(),
});

app.post('/api/syllabus/parse', async (req: Request, res: Response) => {
  const parsed = parseSyllabusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid syllabus input payload.' });
    return;
  }
  const { text, fileBase64, fileMimeType, branch, year, semester } = parsed.data;
  if ((!text || text.trim().length < 5) && (!fileBase64 || !fileMimeType)) {
    res.status(400).json({ error: 'Please paste syllabus text or upload a PDF/image file.' });
    return;
  }
  try {
    const subjects = await parseSyllabusWithGemini({
      text: text?.trim(),
      fileBase64,
      fileMimeType,
      branch,
      year,
      semester,
    });
    res.json({ subjects });
  } catch (err) {
    const info = formatGeminiError(err);
    console.error('Syllabus parse error:', info.message);
    res.status(info.status).json({ error: info.message });
  }
});

const youtubeSearchSchema = z.object({
  subject: z.string().min(1).max(120),
  language: z.string().max(40).optional(),
});

app.get('/api/youtube/search', async (req: Request, res: Response) => {
  const parsed = youtubeSearchSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid subject name.' });
    return;
  }

  const { subject, language } = parsed.data;
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  if (apiKey && apiKey.length > 5) {
    try {
      const q = [subject, 'playlist', 'B.Tech', language || 'English'].join(' ');
      const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      searchUrl.searchParams.set('part', 'snippet');
      searchUrl.searchParams.set('type', 'playlist');
      searchUrl.searchParams.set('maxResults', '8');
      searchUrl.searchParams.set('q', q);
      searchUrl.searchParams.set('key', apiKey);

      const searchRes = await fetch(searchUrl.toString());
      if (!searchRes.ok) {
        throw new Error(`YouTube search HTTP ${searchRes.status}`);
      }
      const searchData = (await searchRes.json()) as {
        items?: Array<{
          id?: { playlistId?: string };
          snippet?: {
            title?: string;
            channelTitle?: string;
            thumbnails?: {
              high?: { url?: string };
              medium?: { url?: string };
              default?: { url?: string };
            };
          };
        }>;
      };

      const playlistIds = (searchData.items || [])
        .map((item) => item.id?.playlistId)
        .filter((id): id is string => Boolean(id));

      const countsMap = new Map<string, number>();
      if (playlistIds.length > 0) {
        const metaUrl = new URL('https://www.googleapis.com/youtube/v3/playlists');
        metaUrl.searchParams.set('part', 'contentDetails');
        metaUrl.searchParams.set('id', playlistIds.join(','));
        metaUrl.searchParams.set('key', apiKey);
        const metaRes = await fetch(metaUrl.toString());
        if (metaRes.ok) {
          const metaData = (await metaRes.json()) as {
            items?: Array<{ id?: string; contentDetails?: { itemCount?: number } }>;
          };
          for (const m of metaData.items || []) {
            if (m.id && typeof m.contentDetails?.itemCount === 'number') {
              countsMap.set(m.id, m.contentDetails.itemCount);
            }
          }
        }
      }

      const playlists = (searchData.items || [])
        .filter((item) => item.id?.playlistId)
        .map((item) => {
          const pid = item.id!.playlistId!;
          const thumb =
            item.snippet?.thumbnails?.high?.url ||
            item.snippet?.thumbnails?.medium?.url ||
            item.snippet?.thumbnails?.default?.url ||
            pickThumbnailForSubject(subject);
          return {
            playlistId: pid,
            title: item.snippet?.title || `${subject} Course`,
            channelTitle: item.snippet?.channelTitle || 'YouTube Educator',
            language: language || 'English',
            thumbnailUrl: thumb,
            videoCount: countsMap.get(pid) || 20,
            source: 'youtube' as const,
          };
        });

      if (playlists.length > 0) {
        res.json({ source: 'youtube', playlists });
        return;
      }
    } catch (err) {
      console.warn('YouTube Data API fallback triggered:', err instanceof Error ? err.message : err);
    }
  }

  const curated = searchCuratedPlaylists(subject, language).map((p) => ({
    playlistId: p.playlistId,
    title: p.title,
    channelTitle: p.channelTitle,
    language: p.language,
    thumbnailUrl: p.thumbnailUrl,
    videoCount: p.videos.length,
    source: 'curated' as const,
  }));

  res.json({ source: 'curated', playlists: curated });
});

app.get('/api/youtube/playlist/:playlistId', async (req: Request, res: Response) => {
  const playlistId = String(req.params.playlistId || '').trim();
  const subjectHint = typeof req.query.subject === 'string' ? req.query.subject : '';
  if (!/^[a-zA-Z0-9_-]{6,100}$/.test(playlistId)) {
    res.status(400).json({ error: 'Invalid playlist ID.' });
    return;
  }

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (apiKey && apiKey.length > 5) {
    try {
      const itemsUrl = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      itemsUrl.searchParams.set('part', 'snippet,contentDetails');
      itemsUrl.searchParams.set('maxResults', '50');
      itemsUrl.searchParams.set('playlistId', playlistId);
      itemsUrl.searchParams.set('key', apiKey);

      const itemsRes = await fetch(itemsUrl.toString());
      if (!itemsRes.ok) {
        throw new Error(`YouTube playlistItems HTTP ${itemsRes.status}`);
      }
      const itemsData = (await itemsRes.json()) as {
        items?: Array<{
          snippet?: {
            title?: string;
            position?: number;
            channelTitle?: string;
            videoOwnerChannelTitle?: string;
            thumbnails?: {
              high?: { url?: string };
              medium?: { url?: string };
            };
          };
          contentDetails?: { videoId?: string };
        }>;
      };

      const validItems = (itemsData.items || []).filter(
        (item) =>
          item.contentDetails?.videoId &&
          item.snippet?.title !== 'Private video' &&
          item.snippet?.title !== 'Deleted video'
      );

      const videoIds = validItems.map((i) => i.contentDetails!.videoId!).slice(0, 50);
      const durationMap = new Map<string, string>();
      if (videoIds.length > 0) {
        const vidUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
        vidUrl.searchParams.set('part', 'contentDetails');
        vidUrl.searchParams.set('id', videoIds.join(','));
        vidUrl.searchParams.set('key', apiKey);
        const vidRes = await fetch(vidUrl.toString());
        if (vidRes.ok) {
          const vidData = (await vidRes.json()) as {
            items?: Array<{ id?: string; contentDetails?: { duration?: string } }>;
          };
          for (const v of vidData.items || []) {
            if (v.id) {
              durationMap.set(v.id, formatIsoDuration(v.contentDetails?.duration));
            }
          }
        }
      }

      if (validItems.length > 0) {
        const videos = validItems.map((item, idx) => {
          const vid = item.contentDetails!.videoId!;
          return {
            id: vid,
            videoId: vid,
            title: item.snippet?.title || `Lecture ${idx + 1}`,
            duration: durationMap.get(vid) || '12:00',
            position: item.snippet?.position ?? idx,
          };
        });
        res.json({
          playlistId,
          source: 'youtube',
          videos,
        });
        return;
      }
    } catch (err) {
      console.warn('YouTube playlist fetch fallback:', err instanceof Error ? err.message : err);
    }
  }

  const curated =
    getCuratedPlaylistById(playlistId) || searchCuratedPlaylists(subjectHint || 'DBMS')[0];
  res.json({
    playlistId: curated.playlistId,
    source: 'curated',
    title: curated.title,
    channelTitle: curated.channelTitle,
    language: curated.language,
    thumbnailUrl: curated.thumbnailUrl,
    videos: curated.videos,
  });
});

const summarizeSchema = z.object({
  subjectName: z.string().min(1).max(150),
  unitTitle: z.string().max(180).optional(),
  videoTitle: z.string().min(1).max(220),
  topics: z.array(z.string().max(140)).max(15).optional(),
  language: z.string().max(40).optional(),
});

app.post('/api/ai/summarize', async (req: Request, res: Response) => {
  const parsed = summarizeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid summary request.' });
    return;
  }
  try {
    const summary = await summarizeTopicWithGemini(parsed.data);
    res.json({ summary });
  } catch (err) {
    const info = formatGeminiError(err);
    console.error('Summarize error:', info.message);
    res.status(info.status).json({ error: info.message });
  }
});

const quizSchema = z.object({
  subjectName: z.string().min(1).max(150),
  unitTitle: z.string().max(180).optional(),
  videoTitle: z.string().max(220).optional(),
  topics: z.array(z.string().max(140)).max(15).optional(),
});

app.post('/api/ai/quiz', async (req: Request, res: Response) => {
  const parsed = quizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz request.' });
    return;
  }
  try {
    const questions = await generateQuizWithGemini(parsed.data);
    res.json({ questions });
  } catch (err) {
    const info = formatGeminiError(err);
    console.error('Quiz error:', info.message);
    res.status(info.status).json({ error: info.message });
  }
});

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SyllabYT server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
