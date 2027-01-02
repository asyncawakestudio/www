import {
  Backdrop,
  Box,
  Button,
  IconButton,
  Link,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ModeEdit as EditModeIcon,
  Preview as PreviewModeIcon,
  SaveAlt as SaveIcon,
  QrCodeScanner,
} from "@mui/icons-material";
import React from "react";
import Markdown from "react-markdown";
import { useNavigate, useParams } from "react-router";
import { QRCodeSVG as QR } from "qrcode.react";
import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";

import style from "./Zettel.module.css";

type AppSchema = {
  content: string;
};

/* A single share link can only carry so much before it stops being pasteable/scannable. */
const MAX_PART_CHARS = 1800;
/* Multi-part marker and field separator. lz-string's alphabet (A-Za-z0-9+-$) excludes ".", so it is a safe delimiter. */
const PART_PREFIX = "m";
const PART_SEP = ".";
/* A QR code can't encode beyond its capacity; past this the encoder throws, so show a fallback instead. */
const QR_MAX_CHARS = 2000;

/* Whether a value is small enough to render as a scannable QR code. */
export function fitsQr(value: string): boolean {
  return value.length <= QR_MAX_CHARS;
}

export type Part = { id: string; total: number; index: number; chunk: string };

/* Serialize state to a compressed, URL-safe string; lz-string output needs no base64 step. */
export function serialize(data: AppSchema): string {
  return compressToEncodedURIComponent(JSON.stringify(data));
}

/* Restore content from a single-hash URL; empty on missing/invalid. */
export function deserialize(hash: string | undefined): string {
  if (!hash) return "";
  try {
    const json = decompressFromEncodedURIComponent(hash);
    if (json) return (JSON.parse(json) as AppSchema).content;
  } catch {
    /* Not a compressed hash — fall through to the legacy base64 format. */
  }
  try {
    /* Links created before compression stored raw base64 JSON. */
    return (JSON.parse(window.atob(hash)) as AppSchema).content;
  } catch {
    return "";
  }
}

/* Produce the share hash(es): one when it fits, else N multi-part hashes the recipient reassembles. */
export function toShareHashes(
  data: AppSchema,
  maxPartChars = MAX_PART_CHARS,
): string[] {
  const blob = serialize(data);
  if (blob.length <= maxPartChars) return [blob];
  /* Split the already-compressed blob; compressing per-chunk would wreck the ratio. */
  const chunks: string[] = [];
  for (let i = 0; i < blob.length; i += maxPartChars) {
    chunks.push(blob.slice(i, i + maxPartChars));
  }
  const id = Math.random().toString(36).slice(2, 8);
  return chunks.map((chunk, i) =>
    [PART_PREFIX, id, chunks.length, i + 1, chunk].join(PART_SEP),
  );
}

/* Parse one multi-part hash; null if it is not a well-formed part. */
export function parsePart(hash: string): Part | null {
  if (!hash.startsWith(PART_PREFIX + PART_SEP)) return null;
  const fields = hash.split(PART_SEP);
  if (fields.length !== 5) return null;
  const [, id, totalStr, indexStr, chunk] = fields;
  const total = Number(totalStr);
  const index = Number(indexStr);
  if (!id || !chunk) return null;
  if (!Number.isInteger(total) || !Number.isInteger(index)) return null;
  if (index < 1 || index > total) return null;
  return { id, total, index, chunk };
}

/* Pull every valid part out of pasted text (full links or raw hashes, any separator). */
export function collectParts(text: string): Part[] {
  const out: Part[] = [];
  for (const token of text.split(/\s+/)) {
    if (!token) continue;
    /* Accept a full URL by starting from the part marker. */
    const at = token.indexOf(PART_PREFIX + PART_SEP);
    const candidate = at >= 0 ? token.slice(at) : token;
    const part = parsePart(candidate);
    if (part) out.push(part);
  }
  return out;
}

/* Reassemble parts of one share id; content is null until every part is present. */
export function assemble(parts: Part[]): {
  have: number;
  total: number;
  content: string | null;
} {
  if (parts.length === 0) return { have: 0, total: 0, content: null };
  /* The first part fixes the share id and count; ignore stray parts from other shares. */
  const { id, total } = parts[0];
  const byIndex = new Map<number, string>();
  for (const part of parts) {
    if (part.id === id && part.total === total) byIndex.set(part.index, part.chunk);
  }
  const have = byIndex.size;
  if (have < total) return { have, total, content: null };
  let blob = "";
  for (let i = 1; i <= total; i += 1) blob += byIndex.get(i) ?? "";
  try {
    /* A bad concatenation fails to decompress — lz-string acts as the integrity check. */
    const json = decompressFromEncodedURIComponent(blob);
    return { have, total, content: json ? (JSON.parse(json) as AppSchema).content : "" };
  } catch {
    return { have, total, content: "" };
  }
}

export default function Zettel() {
  const { hash } = useParams();
  const navigate = useNavigate();

  /* A part-shaped hash means this link is one piece of a multi-part note. */
  const urlPart = React.useMemo(() => parsePart(hash ?? ""), [hash]);

  const [content, setContent] = React.useState<string>(() =>
    deserialize(hash),
  );
  const [isQRVisible, setIsQRVisible] = React.useState<boolean>(false);
  const [mode, setMode] = React.useState<"Edit" | "Preview">("Preview");
  const [shareLinks, setShareLinks] = React.useState<string[] | null>(null);
  const [importText, setImportText] = React.useState<string>("");
  const [imported, setImported] = React.useState<boolean>(false);

  /* While importing, combine the link's own part with any the recipient pastes. */
  const gathered = urlPart ? [urlPart, ...collectParts(importText)] : [];
  const { have, total, content: assembled } = assemble(gathered);

  const openImported = () => {
    /* Load the reassembled note and leave import mode (explicit action, not an effect). */
    if (assembled === null) return;
    setContent(assembled);
    setImported(true);
    setMode("Preview");
  };

  const handleContentChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setContent(event.target.value);
  };

  const shareNow = () => {
    const hashes = toShareHashes({ content });
    if (hashes.length === 1) {
      /* Fits in one link — keep the shareable address bar behaviour. */
      navigate(`/service/zk/${hashes[0]}`);
      return;
    }
    const base = `${window.location.origin}${window.location.pathname}#/service/zk/`;
    setShareLinks(hashes.map((h) => base + h));
  };

  const handleSaveAction = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey && event.key === "s") {
      event.preventDefault();
      shareNow();
    }
  };

  const handleModeChange = () => {
    setMode(mode === "Edit" ? "Preview" : "Edit");
  };

  const handleQRVisibleChange = () => {
    setIsQRVisible(!isQRVisible);
  };

  /* Import view: this link is one part and the note is not yet complete. */
  if (urlPart && !imported) {
    return (
      <Box
        className={style.Box}
        sx={{ maxWidth: 960, mx: "auto", px: 3, py: 4 }}
      >
        <Typography variant="h6">Multi-part note</Typography>
        <Typography data-testid="import-progress" sx={{ mt: 1 }}>
          {have} of {total} parts loaded. Paste the remaining part links below —
          the note assembles once all are present.
        </Typography>
        <TextField
          multiline
          minRows={4}
          fullWidth
          data-testid="import-box"
          sx={{ mt: 2 }}
          placeholder="Paste the other part links here, one per line…"
          value={importText}
          onChange={(event) => setImportText(event.target.value)}
        />
        {assembled !== null && (
          <Button
            data-testid="import-open"
            sx={{ mt: 2 }}
            variant="contained"
            onClick={openImported}
          >
            Open note
          </Button>
        )}
      </Box>
    );
  }

  return (
    <Box className={style.Box} sx={{ maxWidth: 960, mx: "auto", px: 3, py: 4 }}>
      <Box className={style.Header}>
        <Tooltip
          sx={{ position: "absolute", left: 10 }}
          title="Just another zettelkasten — back to Async Awake Studio"
        >
          <Link className={style.Title} href="#/" underline="none">
            [zk]
          </Link>
        </Tooltip>
        <Tooltip title="Generate QR Code">
          <IconButton
            className={style.Button}
            data-testid="qr"
            onClick={handleQRVisibleChange}
          >
            <QrCodeScanner fontSize="large" />
          </IconButton>
        </Tooltip>
        <Tooltip title={mode === "Edit" ? "Preview" : "Edit"}>
          <IconButton
            className={style.Button}
            data-testid="mode"
            onClick={handleModeChange}
          >
            {mode === "Edit" ? (
              <PreviewModeIcon fontSize="large" />
            ) : (
              <EditModeIcon fontSize="large" />
            )}
          </IconButton>
        </Tooltip>
        <Tooltip title="Save">
          <IconButton
            className={style.Button}
            data-testid="save"
            onClick={shareNow}
          >
            <SaveIcon fontSize="large" />
          </IconButton>
        </Tooltip>
      </Box>
      {mode === "Edit" ? (
        <TextField
          multiline
          data-testid="content"
          onChange={handleContentChange}
          onKeyDown={handleSaveAction}
          sx={{
            "& .MuiOutlinedInput-root": {
              "& fieldset": {
                border: "0px",
                padding: "0px",
              },
            },
          }}
          placeholder="Start your knowledge base from your browser.. Press the Edit icon (or middle icon on top right) type something, press Ctrl+S (right icon on top right if on mobile), copy URL and share to someone."
          value={content}
        />
      ) : (
        <Markdown>
          {content === ""
            ? "Start your knowledge base from your browser.. Press the Edit icon (or middle icon on top right) type something, press Ctrl+S (right icon on top right if on mobile), copy URL and share to someone."
            : content}
        </Markdown>
      )}
      <Backdrop
        sx={(theme) => ({ color: "#fff", zIndex: theme.zIndex.drawer + 1 })}
        className={style.Overlay}
        data-testid="overlay"
        open={isQRVisible}
        onClick={handleQRVisibleChange}
      >
        <Box className={style.QRCard}>
          {fitsQr(window.location.href) ? (
            <>
              <QR
                bgColor="#FFFFFF"
                fgColor="#111111"
                marginSize={2}
                value={window.location.href}
              />
              <Typography sx={{ color: "text.secondary" }} variant="body2">
                Scan now to share!
              </Typography>
            </>
          ) : (
            <Typography data-testid="qr-too-long" sx={{ color: "text.secondary" }} variant="body2">
              This note is too large for a QR code — press Save to get shareable
              part links instead.
            </Typography>
          )}
        </Box>
      </Backdrop>
      <Backdrop
        sx={(theme) => ({ color: "#fff", zIndex: theme.zIndex.drawer + 1 })}
        data-testid="share-links"
        open={shareLinks !== null}
        onClick={() => setShareLinks(null)}
      >
        <Box
          className={style.QRCard}
          onClick={(event) => event.stopPropagation()}
          sx={{ maxWidth: 560, width: "90%", textAlign: "left" }}
        >
          <Typography variant="h6">
            Too long for one link — {shareLinks?.length} parts
          </Typography>
          <Typography sx={{ color: "text.secondary", mb: 1 }} variant="body2">
            Share all parts. The recipient opens any one and pastes the rest.
          </Typography>
          {shareLinks?.map((link, i) => (
            <Box key={link} sx={{ display: "flex", gap: 1, mb: 1 }}>
              <TextField
                size="small"
                fullWidth
                value={link}
                slotProps={{ input: { readOnly: true } }}
              />
              <Button
                size="small"
                onClick={() => void navigator.clipboard?.writeText(link)}
              >
                Copy {i + 1}
              </Button>
            </Box>
          ))}
        </Box>
      </Backdrop>
    </Box>
  );
}
