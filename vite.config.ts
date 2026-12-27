import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local middleware plugin for optional Telegram Bot audio sync
 * and CORS-safe iTunes API proxying.
 * Tokens are sent via X-Telegram-Token header and never persisted on disk.
 */
function mediaBridgePlugin(): Plugin {
  const attachMiddleware = (middlewares: import('connect').Server) => {
    middlewares.use(async (req, res, next) => {
      const reqUrl = req.url || '';

      // 1. Optional Telegram Bot API Bridge
      if (reqUrl.startsWith('/api/telegram/')) {
        const token = req.headers['x-telegram-token'];
        const urlObj = new URL(reqUrl, 'http://localhost');
        const queryToken = urlObj.searchParams.get('token');
        const botToken = typeof token === 'string' && token ? token : queryToken || '';

        if (!botToken || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(botToken.trim())) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, description: 'Token de bot Telegram invalide ou manquant.' }));
          return;
        }

        const cleanToken = botToken.trim();

        try {
          if (urlObj.pathname === '/api/telegram/me') {
            const upstream = await fetch(`https://api.telegram.org/bot${cleanToken}/getMe`);
            const data = await upstream.text();
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(data);
            return;
          }

          if (urlObj.pathname === '/api/telegram/updates') {
            const offset = urlObj.searchParams.get('offset');
            const allowed = encodeURIComponent(
              JSON.stringify(['message', 'channel_post', 'edited_message', 'edited_channel_post'])
            );
            const qs = offset
              ? `?offset=${encodeURIComponent(offset)}&limit=100&allowed_updates=${allowed}`
              : `?limit=100&allowed_updates=${allowed}`;
            const upstream = await fetch(`https://api.telegram.org/bot${cleanToken}/getUpdates${qs}`);
            const data = await upstream.text();
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(data);
            return;
          }

          if (urlObj.pathname === '/api/telegram/scan-channel' && req.method === 'POST') {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as {
              channel?: string | number;
              userChatId?: number | string;
              fromId?: number;
              toId?: number;
            };

            const channel = body.channel;
            const userChatId = body.userChatId;
            const fromId = Math.max(1, Number(body.fromId) || 1);
            const toId = Math.max(fromId, Math.min(fromId + 79, Number(body.toId) || fromId + 39));

            if (!channel || !userChatId) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: false,
                  description:
                    'Canal ou chat privé manquant. Envoyez /start à votre bot sur Telegram puis cliquez sur Synchroniser.',
                })
              );
              return;
            }

            // First verify the bot can see the channel via getChat
            const chatRes = await fetch(
              `https://api.telegram.org/bot${cleanToken}/getChat?chat_id=${encodeURIComponent(
                String(channel)
              )}`
            );
            const chatJson = (await chatRes.json()) as {
              ok: boolean;
              result?: { id: number; title?: string; username?: string };
              description?: string;
            };
            if (!chatJson.ok) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: false,
                  description: `Impossible d'accéder au canal (${chatJson.description || 'chat introuvable'}). Vérifiez que votre bot est bien ajouté comme Administrateur du canal.`,
                })
              );
              return;
            }

            const chatTitle = chatJson.result?.title || chatJson.result?.username || String(channel);
            const foundMessages: unknown[] = [];
            let scannedCount = 0;
            let skippedTooLarge = 0;
            let permissionError: string | null = null;

            // Scan newest to oldest so the latest songs are found immediately
            for (let msgId = toId; msgId >= fromId; msgId--) {
              scannedCount++;
              const fwdUrl = `https://api.telegram.org/bot${cleanToken}/forwardMessage`;
              const fwdPayload = JSON.stringify({
                chat_id: userChatId,
                from_chat_id: channel,
                message_id: msgId,
                disable_notification: true,
              });

              let fwdRes = await fetch(fwdUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: fwdPayload,
              });
              let fwdJson = (await fwdRes.json()) as {
                ok: boolean;
                error_code?: number;
                description?: string;
                parameters?: { retry_after?: number };
                result?: {
                  message_id: number;
                  date?: number;
                  audio?: { file_size?: number };
                  document?: { file_size?: number; mime_type?: string; file_name?: string };
                  voice?: { file_size?: number };
                };
              };

              // Handle Telegram flood control gracefully
              if (!fwdJson.ok && fwdJson.error_code === 429 && fwdJson.parameters?.retry_after) {
                const waitMs = Math.min(fwdJson.parameters.retry_after, 6) * 1000;
                await new Promise((r) => setTimeout(r, waitMs));
                fwdRes = await fetch(fwdUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: fwdPayload,
                });
                fwdJson = (await fwdRes.json()) as typeof fwdJson;
              }

              if (!fwdJson.ok) {
                const desc = (fwdJson.description || '').toLowerCase();
                if (
                  desc.includes('bot was blocked') ||
                  desc.includes('chat not found') ||
                  desc.includes('not enough rights') ||
                  desc.includes('forbidden')
                ) {
                  permissionError = fwdJson.description || 'Permissions insuffisantes';
                  break;
                }
                // Deleted message or non-forwardable service message -> skip
                continue;
              }

              const msg = fwdJson.result;
              if (msg) {
                // Immediately delete temporary forwarded copy from user's DM so chat stays clean
                fetch(`https://api.telegram.org/bot${cleanToken}/deleteMessage`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: userChatId,
                    message_id: msg.message_id,
                  }),
                }).catch(() => {});

                const hasAudio =
                  Boolean(msg.audio) ||
                  Boolean(msg.voice) ||
                  Boolean(
                    msg.document &&
                      (msg.document.mime_type?.startsWith('audio/') ||
                        /\.(mp3|m4a|wav|flac|ogg|aac|opus)$/i.test(msg.document.file_name || ''))
                  );

                if (hasAudio) {
                  const fileSize =
                    msg.audio?.file_size || msg.document?.file_size || msg.voice?.file_size || 0;
                  if (fileSize > 20 * 1024 * 1024) {
                    skippedTooLarge++;
                  } else {
                    foundMessages.push({
                      ...msg,
                      original_message_id: msgId,
                      channel_title: chatTitle,
                    });
                  }
                }
              }

              // Small pause every 10 messages to stay well below Telegram rate limits
              if (scannedCount % 10 === 0) {
                await new Promise((r) => setTimeout(r, 350));
              }
            }

            res.statusCode = permissionError ? 403 : 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: !permissionError,
                description: permissionError || undefined,
                chatTitle,
                chatId: chatJson.result?.id,
                scannedCount,
                skippedTooLarge,
                messages: foundMessages,
              })
            );
            return;
          }

          if (urlObj.pathname === '/api/telegram/stream') {
            const fileId = urlObj.searchParams.get('file_id');
            if (!fileId) {
              res.statusCode = 400;
              res.end('Missing file_id');
              return;
            }
            const fileInfoRes = await fetch(
              `https://api.telegram.org/bot${cleanToken}/getFile?file_id=${encodeURIComponent(fileId)}`
            );
            const fileInfo = (await fileInfoRes.json()) as {
              ok: boolean;
              result?: { file_path?: string };
              description?: string;
            };
            if (!fileInfo.ok || !fileInfo.result?.file_path) {
              res.statusCode = 404;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(fileInfo));
              return;
            }
            const fileUrl = `https://api.telegram.org/file/bot${cleanToken}/${fileInfo.result.file_path}`;
            const rangeHeader = req.headers.range;
            const upstream = await fetch(fileUrl, {
              headers: rangeHeader ? { Range: rangeHeader } : undefined,
            });

            res.statusCode = upstream.status;
            const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
            const contentLength = upstream.headers.get('content-length');
            const contentRange = upstream.headers.get('content-range');
            const acceptRanges = upstream.headers.get('accept-ranges');

            res.setHeader('Content-Type', contentType);
            if (contentLength) res.setHeader('Content-Length', contentLength);
            if (contentRange) res.setHeader('Content-Range', contentRange);
            if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);

            const arrayBuffer = await upstream.arrayBuffer();
            res.end(Buffer.from(arrayBuffer));
            return;
          }
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              description: err instanceof Error ? err.message : 'Erreur de connexion à Telegram',
            })
          );
          return;
        }
      }

      // 2. Self-hosted Media Server proxy (Navidrome / OpenSubsonic / Jellyfin)
      // Avoids browser CORS blocks on LAN/localhost servers and preserves HTTP Range seeking for FLAC/MP3
      if (reqUrl.startsWith('/api/media-server/proxy')) {
        try {
          const urlObj = new URL(reqUrl, 'http://localhost');
          const target = urlObj.searchParams.get('target');
          if (!target || !/^https?:\/\//i.test(target)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'URL cible invalide (doit commencer par http:// ou https://).' }));
            return;
          }

          const forwardHeaders: Record<string, string> = {};
          const authHeader = req.headers['x-media-auth'];
          if (typeof authHeader === 'string' && authHeader) {
            forwardHeaders['X-Emby-Authorization'] = authHeader;
            forwardHeaders['Authorization'] = authHeader;
          }
          const tokenHeader = req.headers['x-media-token'];
          if (typeof tokenHeader === 'string' && tokenHeader) {
            forwardHeaders['X-Emby-Token'] = tokenHeader;
          }
          if (req.headers['content-type']) {
            forwardHeaders['Content-Type'] = String(req.headers['content-type']);
          }
          if (req.headers.range) {
            forwardHeaders['Range'] = String(req.headers.range);
          }

          let bodyBuf: Buffer | undefined;
          if (req.method && !['GET', 'HEAD'].includes(req.method.toUpperCase())) {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            bodyBuf = Buffer.concat(chunks);
          }

          const upstream = await fetch(target, {
            method: req.method || 'GET',
            headers: forwardHeaders,
            body: bodyBuf,
          });

          res.statusCode = upstream.status;
          const passthroughHeaders = [
            'content-type',
            'content-length',
            'content-range',
            'accept-ranges',
            'cache-control',
          ];
          for (const h of passthroughHeaders) {
            const val = upstream.headers.get(h);
            if (val) res.setHeader(h, val);
          }

          if (upstream.body) {
            const reader = upstream.body.getReader();
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value) res.write(Buffer.from(value));
            }
            res.end();
          } else {
            const buf = await upstream.arrayBuffer();
            res.end(Buffer.from(buf));
          }
          return;
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error:
                err instanceof Error
                  ? `Impossible de joindre le serveur musical : ${err.message}`
                  : 'Impossible de joindre le serveur musical',
            })
          );
          return;
        }
      }

      // 3. CORS-safe Deezer public catalog proxy (high rate limit: 50 req / 5s for fast metadata classification)
      if (reqUrl.startsWith('/api/deezer/')) {
        try {
          const targetPath = reqUrl.replace(/^\/api\/deezer/, '');
          const upstream = await fetch(`https://api.deezer.com${targetPath}`);
          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=300');
          res.end(text);
          return;
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ data: [], error: String(err) }));
          return;
        }
      }

      // 4. CORS-safe iTunes Search & Lookup proxy
      if (reqUrl.startsWith('/api/itunes/')) {
        try {
          const targetPath = reqUrl.replace(/^\/api\/itunes/, '');
          const upstream = await fetch(`https://itunes.apple.com${targetPath}`);
          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=300');
          res.end(text);
          return;
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ results: [], error: String(err) }));
          return;
        }
      }

      next();
    });
  };

  return {
    name: 'apple-music-media-bridge',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), mediaBridgePlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: '::',
  },
});
